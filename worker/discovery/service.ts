import type {
  DiscoveryLeagueCard,
  DiscoveryResponse,
  DiscoveryUser,
  LeagueSummaryResponse,
} from "../../shared/api/discovery";
import {
  mapReceptionScoring,
  mapSleeperLeagueType,
  mapSuperflex,
  mapTePremium,
  sleeperAvatarUrl,
} from "../../shared/sleeper/display";
import { normalizeLeague, normalizeSleeperUser } from "../normalize";
import { enrichLeaguesWithParticipation } from "../portfolio/participation";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeague } from "../sleeper/schemas/league";
import type { SleeperUser } from "../sleeper/schemas/user";

type AssembleOptions = {
  /** Walk league history so titles and age are on the first profile payload. */
  enrichParticipation?: boolean;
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
  };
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
  options: AssembleOptions = {},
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

  let leagues = mergeLeagueCards(primaryCards, adjacentCards);
  if (options.enrichParticipation && leagues.length > 0) {
    leagues = await enrichLeaguesWithParticipation(
      client,
      user.managerId,
      leagues,
      new Map(),
    );
  }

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
  return assembleDiscovery(client, userDto);
}

export async function discoverByUserId(
  client: SleeperClient,
  userId: string,
  options: AssembleOptions = {},
): Promise<DiscoveryResponse> {
  const userDto = await client.getUser(userId);
  return assembleDiscovery(client, userDto, options);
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
