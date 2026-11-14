import type {
  DiscoveryLeagueCard,
  DiscoveryResponse,
  DiscoveryUser,
  LeagueSummaryResponse,
} from "../../shared/api/discovery";
import type { SeasonRoster } from "../../shared/domain/league";
import {
  mapReceptionScoring,
  mapSleeperLeagueType,
  mapSuperflex,
  mapTePremium,
  sleeperAvatarUrl,
} from "../../shared/sleeper/display";
import { compareByStandings } from "../../shared/sleeper/standingsOrder";
import { normalizeLeague, normalizeSleeperUser } from "../normalize";
import { normalizeRosters } from "../normalize/roster";
import { enrichLeaguesWithParticipation } from "../portfolio/participation";
import type { SleeperClient } from "../sleeper/client";
import { mapWithConcurrency } from "../sleeper/concurrency";
import type { SleeperLeague, SleeperRoster } from "../sleeper/schemas/league";
import type { SleeperUser } from "../sleeper/schemas/user";

type AssembleOptions = {
  /** Walk league history so titles and age are on the first profile payload. */
  enrichParticipation?: boolean;
  /** Record, seed, and points. Lists that never show them leave this off. */
  boardStats?: boolean;
};

function toDiscoveryUser(dto: SleeperUser): DiscoveryUser {
  const user = normalizeSleeperUser(dto);
  return {
    managerId: user.managerId,
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    avatarUrl: sleeperAvatarUrl(user.avatar),
  };
}

function toLeagueCard(
  dto: SleeperLeague,
  options?: { fromAdjacentSeason?: boolean },
): DiscoveryLeagueCard {
  const league = normalizeLeague(dto);
  return {
    leagueSeasonId: league.leagueSeasonId,
    name: league.name,
    season: league.season,
    status: league.status,
    sport: league.sport,
    totalRosters: league.totalRosters,
    avatar: league.avatar,
    avatarUrl: sleeperAvatarUrl(league.avatar),
    leagueType: mapSleeperLeagueType(league.settings),
    previousLeagueSeasonId: league.previousLeagueSeasonId,
    displayOrder: dto.display_order ?? null,
    fromAdjacentSeason: options?.fromAdjacentSeason ?? false,
    seasonsParticipated: null,
    leagueAgeYears: null,
    championships: null,
    runnerUpFinishes: null,
    participationSeasons: null,
    receptionScoring: mapReceptionScoring(league.scoringSettings),
    isSuperflex: mapSuperflex(league.rosterPositions),
    isTePremium: mapTePremium(league.scoringSettings),
    wins: null,
    losses: null,
    ties: null,
    pointsFor: null,
    seed: null,
  };
}

function settingNumber(
  settings: Record<string, unknown> | null | undefined,
  key: string,
): number {
  const value = settings?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function rosterPoints(
  settings: Record<string, unknown> | null | undefined,
  base: string,
  decimal: string,
): number {
  return settingNumber(settings, base) + settingNumber(settings, decimal) / 100;
}

function rosterOwnedBy(roster: SleeperRoster, managerId: string): boolean {
  if (roster.owner_id === managerId) return true;
  return roster.co_owners?.includes(managerId) ?? false;
}

function withoutBoard(card: DiscoveryLeagueCard): DiscoveryLeagueCard {
  return { ...card, wins: null, losses: null, ties: null, pointsFor: null, seed: null };
}

function boardFromRosters(
  card: DiscoveryLeagueCard,
  managerId: string,
  rosters: readonly SleeperRoster[],
): DiscoveryLeagueCard {
  const rows = rosters.map((roster) => {
    const settings = roster.settings ?? null;
    return {
      owned: rosterOwnedBy(roster, managerId),
      wins: settingNumber(settings, "wins"),
      losses: settingNumber(settings, "losses"),
      ties: settingNumber(settings, "ties"),
      pointsFor: rosterPoints(settings, "fpts", "fpts_decimal"),
      pointsAgainst: rosterPoints(settings, "fpts_against", "fpts_against_decimal"),
    };
  });
  const mine = rows.find((row) => row.owned);
  if (!mine || (mine.wins === 0 && mine.losses === 0)) return withoutBoard(card);
  const seed = [...rows].sort(compareByStandings).findIndex((row) => row.owned) + 1;
  if (seed < 1) return withoutBoard(card);
  return {
    ...card,
    wins: mine.wins,
    losses: mine.losses,
    ties: mine.ties,
    pointsFor: Math.round(mine.pointsFor),
    seed,
  };
}

async function attachBoardStats(
  client: SleeperClient,
  managerId: string,
  leagues: DiscoveryLeagueCard[],
): Promise<DiscoveryLeagueCard[]> {
  return mapWithConcurrency(leagues, 5, async (card) => {
    try {
      const rosters = await client.getLeagueRosters(card.leagueSeasonId);
      return boardFromRosters(card, managerId, rosters);
    } catch {
      return withoutBoard(card);
    }
  });
}

async function loadTipRosters(
  client: SleeperClient,
  leagues: DiscoveryLeagueCard[],
): Promise<Map<string, SleeperRoster[]>> {
  const rows = await mapWithConcurrency(leagues, 5, async (card) => {
    try {
      const rosters = await client.getLeagueRosters(card.leagueSeasonId);
      return [card.leagueSeasonId, rosters] as const;
    } catch {
      return [card.leagueSeasonId, null] as const;
    }
  });
  const byId = new Map<string, SleeperRoster[]>();
  for (const [leagueSeasonId, rosters] of rows) {
    if (rosters) byId.set(leagueSeasonId, rosters);
  }
  return byId;
}

function tipRosterMap(
  leagues: DiscoveryLeagueCard[],
  rostersById: Map<string, SleeperRoster[]>,
): Map<string, SeasonRoster[]> {
  const tips = new Map<string, SeasonRoster[]>();
  for (const league of leagues) {
    const rosters = rostersById.get(league.leagueSeasonId);
    if (!rosters) continue;
    tips.set(
      league.leagueSeasonId,
      normalizeRosters(rosters, {
        leagueSeasonId: league.leagueSeasonId,
        season: league.season,
      }),
    );
  }
  return tips;
}

function boardFromRosterMap(
  managerId: string,
  leagues: DiscoveryLeagueCard[],
  rostersById: Map<string, SleeperRoster[]>,
): DiscoveryLeagueCard[] {
  return leagues.map((card) => {
    const rosters = rostersById.get(card.leagueSeasonId);
    if (!rosters) return withoutBoard(card);
    return boardFromRosters(card, managerId, rosters);
  });
}

/** One roster fetch feeds titles and, when asked, the record, seed, and points. */
async function withParticipationAndBoard(
  client: SleeperClient,
  discovery: DiscoveryResponse,
  options: { enrichParticipation: boolean; boardStats: boolean },
): Promise<DiscoveryResponse> {
  if (discovery.leagues.length === 0) return discovery;
  const managerId = discovery.user.managerId;
  if (!options.enrichParticipation) {
    if (options.boardStats) {
      discovery.leagues = await attachBoardStats(client, managerId, discovery.leagues);
    }
    return discovery;
  }
  const rostersById = await loadTipRosters(client, discovery.leagues);
  discovery.leagues = await enrichLeaguesWithParticipation(
    client,
    managerId,
    discovery.leagues,
    tipRosterMap(discovery.leagues, rostersById),
  );
  if (options.boardStats) {
    discovery.leagues = boardFromRosterMap(managerId, discovery.leagues, rostersById);
  }
  return discovery;
}

export function compareLeagueOrder(
  a: { displayOrder: number | null; name: string | null },
  b: { displayOrder: number | null; name: string | null },
): number {
  const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;
  return (a.name ?? "").localeCompare(b.name ?? "");
}

function mergeLeagueCards(
  primary: DiscoveryLeagueCard[],
  adjacent: DiscoveryLeagueCard[],
): DiscoveryLeagueCard[] {
  const byId = new Map<string, DiscoveryLeagueCard>();
  for (const card of adjacent) {
    byId.set(card.leagueSeasonId, card);
  }
  for (const card of primary) {
    byId.set(card.leagueSeasonId, card);
  }
  return [...byId.values()].sort(compareLeagueOrder);
}

async function assembleDiscovery(
  client: SleeperClient,
  userDto: SleeperUser,
): Promise<DiscoveryResponse> {
  const user = toDiscoveryUser(userDto);
  const nflState = await client.getNflState();
  const nflSeason = nflState.league_season ?? nflState.season ?? null;
  const previousNflSeason = nflState.previous_season ?? null;
  const notes: string[] = [];

  if (!nflSeason) {
    return {
      user,
      nflSeason: null,
      previousNflSeason,
      leagues: [],
      notes: ["NFL league season unavailable from Sleeper state."],
    };
  }

  const currentLeagues = await client.getUserLeagues(user.managerId, nflSeason);
  const primaryCards = currentLeagues.map((dto) => toLeagueCard(dto));

  let adjacentCards: DiscoveryLeagueCard[] = [];
  if (previousNflSeason && previousNflSeason !== nflSeason && primaryCards.length === 0) {
    const previousLeagues = await client.getUserLeagues(
      user.managerId,
      previousNflSeason,
    );
    adjacentCards = previousLeagues.map((dto) =>
      toLeagueCard(dto, { fromAdjacentSeason: true }),
    );
    if (adjacentCards.length > 0) {
      notes.push(`Showing leagues from previous NFL season ${previousNflSeason}.`);
    }
  }

  const leagues = mergeLeagueCards(primaryCards, adjacentCards);

  return {
    user,
    nflSeason,
    previousNflSeason,
    leagues,
    notes,
  };
}

export async function discoverByUsername(
  client: SleeperClient,
  username: string,
): Promise<DiscoveryResponse> {
  const userDto = await client.getUser(username);
  const discovery = await assembleDiscovery(client, userDto);
  return withParticipationAndBoard(client, discovery, {
    enrichParticipation: true,
    boardStats: true,
  });
}

export async function discoverByUserId(
  client: SleeperClient,
  userId: string,
  options: AssembleOptions = {},
): Promise<DiscoveryResponse> {
  const userDto = await client.getUser(userId);
  const discovery = await assembleDiscovery(client, userDto);
  return withParticipationAndBoard(client, discovery, {
    enrichParticipation: options.enrichParticipation === true,
    boardStats: options.boardStats === true,
  });
}

export async function getLeagueSummary(
  client: SleeperClient,
  leagueId: string,
): Promise<LeagueSummaryResponse> {
  const dto = await client.getLeague(leagueId);
  return {
    league: toLeagueCard(dto),
    historyImport: {
      status: "assembled_on_request",
      message:
        "Historical seasons and analytics are assembled on demand from Sleeper for each request — nothing is stored in an application database.",
    },
  };
}
