import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import type {
  AssembledSeasonSummary,
  HistoryEndpointGroup,
  HistoryRequestSummary,
} from "../../shared/api/history";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { LeagueSeasonId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import type { Draft, DraftPick, TradedPick, Transaction } from "../../shared/domain/player";
import { mapReceptionScoring, mapSleeperLeagueType, mapSuperflex, mapTePremium, sleeperAvatarUrl } from "../../shared/sleeper/display";
import { walkLeagueChain } from "../history/chain";
import {
  DEFAULT_SEASON_CONCURRENCY,
  DEFAULT_WEEK_CONCURRENCY,
  loadSeasonGroups,
  type SeasonGroupPayload,
} from "../history/groups";
import { RequestMemo } from "../history/memo";
import { createMemoizedSleeper } from "../history/memoizedClient";
import { pairNormalizedMatchups } from "../normalize/matchup";
import { normalizeLeague } from "../normalize";
import { readSettingsNumber } from "../history/bounds";
import {
  resolveLeagueMembership,
  toMembershipDto,
  type MembershipSeasonInput,
} from "../resolve/membership";
import type { SleeperClient } from "../sleeper/client";
import { mapWithConcurrency } from "../sleeper/concurrency";
import type { SleeperLeague } from "../sleeper/schemas/league";
import type { LeagueSeason } from "../../shared/domain/league";

export { DEFAULT_SEASON_CONCURRENCY, DEFAULT_WEEK_CONCURRENCY };

const BASE_ANALYTICS_GROUPS: HistoryEndpointGroup[] = [
  "leagueIdentityData",
  "settingsHistoryData",
  "leagueMemberData",
  "matchupHistoryData",
  "playoffData",
];

const OWNERSHIP_GROUPS: HistoryEndpointGroup[] = ["draftData", "transactionHistoryData"];

/** Draft history only — no matchup / playoff fan-out. */
const DRAFT_CONTEXT_GROUPS: HistoryEndpointGroup[] = [
  "leagueIdentityData",
  "settingsHistoryData",
  "leagueMemberData",
  "draftData",
];

export type LeagueAnalyticsContext = {
  requestedLeagueId: string;
  league: DiscoveryLeagueCard;
  seasons: AssembledSeasonSummary[];
  chronologicalLeagueSeasonIds: string[];
  membership: LeagueMembershipResolutionDto | null;
  allMatchups: NormalizedMatchup[];
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>;
  losersBracketBySeason: Map<string, PlayoffBracketMatch[]>;
  /** Sleeper settings.playoff_teams when present. */
  playoffTeamsBySeason: Map<string, number | null>;
  /** Sleeper settings.league_average_match === 1 when present. */
  leagueAverageMatchBySeason: Map<string, boolean>;
  /** Tip-season rosters for current-member roster display. */
  tipRosters: SeasonRoster[];
  /** Tip-season Sleeper roster_positions, for depth-chart columns. */
  tipRosterPositions: string[] | null;
  /** All season roster snapshots (Tier B ownership evidence). */
  rostersBySeason: Map<string, SeasonRoster[]>;
  /** Present when assembled with includeOwnership. */
  drafts: Draft[];
  draftPicks: DraftPick[];
  transactionsBySeason: Map<string, Transaction[]>;
  ownershipLoaded: boolean;
  seasonsWithPlayoffs: number;
  totalPlayoffGames: number;
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
  chainStoppedReason: string | null;
};

function toLeagueCard(dto: SleeperLeague): DiscoveryLeagueCard {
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
    fromAdjacentSeason: false,
    seasonsParticipated: null,
    leagueAgeYears: null,
    receptionScoring: mapReceptionScoring(league.scoringSettings),
    isSuperflex: mapSuperflex(league.rosterPositions),
    isTePremium: mapTePremium(league.scoringSettings),
  };
}

/**
 * Shared in-memory assembly for overview, manager profiles, H2H, and seasons.
 * Matchups/playoffs load for every connected season (league-scoped only).
 * Pass includeOwnership to also load drafts and transactions (heavier).
 * Pass includeDrafts to load draft boards without transaction history.
 */
export async function assembleLeagueAnalyticsContext(
  client: SleeperClient,
  requestedLeagueId: string,
  options?: {
    /** Week/round fan-out within each season. */
    concurrency?: number;
    /** How many seasons to load at once. */
    seasonConcurrency?: number;
    includeOwnership?: boolean;
    includeDrafts?: boolean;
  },
): Promise<LeagueAnalyticsContext> {
  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);
  const concurrency = options?.concurrency ?? DEFAULT_WEEK_CONCURRENCY;
  const seasonConcurrency = options?.seasonConcurrency ?? DEFAULT_SEASON_CONCURRENCY;
  const includeOwnership = options?.includeOwnership === true;
  const includeDrafts = includeOwnership || options?.includeDrafts === true;
  const groups: HistoryEndpointGroup[] = includeOwnership
    ? [...BASE_ANALYTICS_GROUPS, ...OWNERSHIP_GROUPS]
    : includeDrafts
      ? [...BASE_ANALYTICS_GROUPS, "draftData"]
      : BASE_ANALYTICS_GROUPS;

  const [tipDto, chain, nflState] = await Promise.all([
    sleeper.getLeague(requestedLeagueId),
    walkLeagueChain(sleeper, requestedLeagueId),
    sleeper.getNflState().catch(() => null),
  ]);
  const leagueCard = toLeagueCard(tipDto);
  const currentSeasonLabel = nflState?.league_season ?? nflState?.season ?? null;

  const chronological = [...chain.seasonsNewestFirst].reverse();
  const warnings = [...chain.warnings];
  let partialData = chain.partialData;

  const seasons: AssembledSeasonSummary[] = [];
  const membershipInputs: MembershipSeasonInput[] = [];
  const allMatchups: NormalizedMatchup[] = [];
  const winnersBracketBySeason = new Map<string, PlayoffBracketMatch[]>();
  const losersBracketBySeason = new Map<string, PlayoffBracketMatch[]>();
  const playoffTeamsBySeason = new Map<string, number | null>();
  const leagueAverageMatchBySeason = new Map<string, boolean>();
  const rostersBySeason = new Map<string, SeasonRoster[]>();
  const drafts: Draft[] = [];
  const draftPicks: DraftPick[] = [];
  const transactionsBySeason = new Map<string, Transaction[]>();
  let tipRosters: SeasonRoster[] = [];
  let tipRosterPositions: string[] | null = null;
  let seasonsWithPlayoffs = 0;
  let totalPlayoffGames = 0;

  type SeasonLoad = {
    league: LeagueSeason;
    isTip: boolean;
    isCurrentSeason: boolean;
    loaded: SeasonGroupPayload;
  };

  const seasonLoads = await mapWithConcurrency(
    chronological,
    seasonConcurrency,
    async (league): Promise<SeasonLoad> => {
      const isTip = league.leagueSeasonId === requestedLeagueId;
      const isCurrentSeason =
        currentSeasonLabel != null &&
        league.season != null &&
        league.season === currentSeasonLabel;

      const loaded = await loadSeasonGroups({
        sleeper,
        league,
        groups,
        nflState,
        isCurrentSeason,
        concurrency,
      });

      return { league, isTip, isCurrentSeason, loaded };
    },
  );

  for (const { league, isTip, isCurrentSeason, loaded } of seasonLoads) {
    if (loaded.warnings.length > 0) {
      warnings.push(...loaded.warnings);
      partialData = true;
    }

    seasons.push({
      leagueSeasonId: league.leagueSeasonId,
      season: league.season,
      name: league.name,
      status: league.status,
      totalRosters: league.totalRosters,
      previousLeagueSeasonId: league.previousLeagueSeasonId,
      role: isTip ? "requested" : "historical",
      isCurrentSeason,
      groupsLoaded: loaded.groupsLoaded,
      warnings: loaded.warnings,
      memberCount: loaded.members?.length ?? null,
      rosterCount: loaded.rosters?.length ?? null,
      matchupWeekCount: loaded.matchupsByWeek
        ? Object.keys(loaded.matchupsByWeek).length
        : null,
      winnersBracketGames: loaded.winnersBracket?.length ?? null,
      losersBracketGames: loaded.losersBracket?.length ?? null,
      draftCount: loaded.drafts?.length ?? null,
      transactionRoundCount: loaded.transactionsByRound
        ? Object.keys(loaded.transactionsByRound).length
        : null,
    });

    if (loaded.members && loaded.rosters) {
      membershipInputs.push({
        season: league.season ?? "unknown",
        leagueSeasonId: league.leagueSeasonId,
        isTip,
        members: loaded.members,
        rosters: loaded.rosters,
      });
    }

    if (loaded.rosters) {
      rostersBySeason.set(league.leagueSeasonId, loaded.rosters);
    }

    if (isTip) {
      tipRosterPositions = league.rosterPositions;
      if (loaded.rosters) tipRosters = loaded.rosters;
    }

    if (includeDrafts) {
      if (loaded.drafts) drafts.push(...loaded.drafts);
      if (loaded.draftPicks) draftPicks.push(...loaded.draftPicks);
    }
    if (includeOwnership && loaded.transactionsByRound) {
      const txs = Object.values(loaded.transactionsByRound).flat();
      transactionsBySeason.set(league.leagueSeasonId, txs);
    }

    const ownersByRoster = new Map<number, string | null>();
    for (const roster of loaded.rosters ?? []) {
      ownersByRoster.set(roster.rosterSlotId, roster.managerId);
    }

    if (loaded.matchupsByWeek) {
      for (const entries of Object.values(loaded.matchupsByWeek)) {
        const withOwners = entries.map((entry) => ({
          ...entry,
          managerId: entry.managerId ?? ownersByRoster.get(entry.rosterSlotId) ?? null,
        }));
        const paired = pairNormalizedMatchups(withOwners, {
          settings: league.settings,
          winnersBracket: loaded.winnersBracket ?? undefined,
          losersBracket: loaded.losersBracket ?? undefined,
        });
        allMatchups.push(...paired);
      }
    }

    if (loaded.winnersBracket && loaded.winnersBracket.length > 0) {
      winnersBracketBySeason.set(league.leagueSeasonId, loaded.winnersBracket);
      seasonsWithPlayoffs += 1;
      totalPlayoffGames += loaded.winnersBracket.length + (loaded.losersBracket?.length ?? 0);
    }
    if (loaded.losersBracket && loaded.losersBracket.length > 0) {
      losersBracketBySeason.set(league.leagueSeasonId, loaded.losersBracket);
    }
    playoffTeamsBySeason.set(
      league.leagueSeasonId,
      readSettingsNumber(league.settings, "playoff_teams"),
    );
    leagueAverageMatchBySeason.set(
      league.leagueSeasonId,
      readSettingsNumber(league.settings, "league_average_match") === 1,
    );
  }

  const membership =
    membershipInputs.length > 0
      ? toMembershipDto(
          resolveLeagueMembership({
            leagueHistoryId: `history:${requestedLeagueId}`,
            requestedLeagueId: requestedLeagueId as LeagueSeasonId,
            seasons: membershipInputs,
          }),
        )
      : null;

  if (membership) warnings.push(...membership.warnings);

  const stats = memo.stats();

  return {
    requestedLeagueId,
    league: leagueCard,
    seasons,
    chronologicalLeagueSeasonIds: chronological.map((s) => s.leagueSeasonId),
    membership,
    allMatchups,
    winnersBracketBySeason,
    losersBracketBySeason,
    playoffTeamsBySeason,
    leagueAverageMatchBySeason,
    tipRosters,
    tipRosterPositions,
    rostersBySeason,
    drafts,
    draftPicks,
    transactionsBySeason,
    ownershipLoaded: includeOwnership,
    seasonsWithPlayoffs,
    totalPlayoffGames,
    warnings: [...new Set(warnings)],
    partialData,
    requestSummary: {
      totalCalls: stats.totalCalls,
      uniqueKeys: stats.uniqueKeys,
      dedupedHits: stats.dedupedHits,
      entries: stats.entries,
    },
    chainStoppedReason: chain.chainStoppedReason,
  };
}

export type LeagueDraftContext = {
  requestedLeagueId: string;
  league: DiscoveryLeagueCard;
  seasons: AssembledSeasonSummary[];
  chronologicalLeagueSeasonIds: string[];
  membership: LeagueMembershipResolutionDto | null;
  tipRosters: SeasonRoster[];
  rostersBySeason: Map<string, SeasonRoster[]>;
  drafts: Draft[];
  draftPicks: DraftPick[];
  draftTradedPicks: TradedPick[];
  leagueTradedPicks: TradedPick[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
  chainStoppedReason: string | null;
};

/**
 * Lightweight assembly for draft history / pick lineage.
 * Loads identity, members, and draftData only — no matchup walk.
 */
export async function assembleLeagueDraftContext(
  client: SleeperClient,
  requestedLeagueId: string,
  options?: {
    concurrency?: number;
    seasonConcurrency?: number;
    includeTradedPicks?: boolean;
  },
): Promise<LeagueDraftContext> {
  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);
  const concurrency = options?.concurrency ?? DEFAULT_WEEK_CONCURRENCY;
  const seasonConcurrency = options?.seasonConcurrency ?? DEFAULT_SEASON_CONCURRENCY;

  const [tipDto, chain, nflState] = await Promise.all([
    sleeper.getLeague(requestedLeagueId),
    walkLeagueChain(sleeper, requestedLeagueId),
    sleeper.getNflState().catch(() => null),
  ]);
  const leagueCard = toLeagueCard(tipDto);
  const currentSeasonLabel = nflState?.league_season ?? nflState?.season ?? null;

  const chronological = [...chain.seasonsNewestFirst].reverse();
  const warnings = [...chain.warnings];
  let partialData = chain.partialData;

  const seasons: AssembledSeasonSummary[] = [];
  const membershipInputs: MembershipSeasonInput[] = [];
  const rostersBySeason = new Map<string, SeasonRoster[]>();
  const drafts: Draft[] = [];
  const draftPicks: DraftPick[] = [];
  const draftTradedPicks: TradedPick[] = [];
  const leagueTradedPicks: TradedPick[] = [];
  let tipRosters: SeasonRoster[] = [];

  type SeasonLoad = {
    league: LeagueSeason;
    isTip: boolean;
    isCurrentSeason: boolean;
    loaded: SeasonGroupPayload;
  };

  const seasonLoads = await mapWithConcurrency(
    chronological,
    seasonConcurrency,
    async (league): Promise<SeasonLoad> => {
      const isTip = league.leagueSeasonId === requestedLeagueId;
      const isCurrentSeason =
        currentSeasonLabel != null &&
        league.season != null &&
        league.season === currentSeasonLabel;

      const loaded = await loadSeasonGroups({
        sleeper,
        league,
        groups: DRAFT_CONTEXT_GROUPS,
        nflState,
        isCurrentSeason,
        concurrency,
        includeTradedPicks: options?.includeTradedPicks ?? false,
      });

      return { league, isTip, isCurrentSeason, loaded };
    },
  );

  for (const { league, isTip, isCurrentSeason, loaded } of seasonLoads) {
    if (loaded.warnings.length > 0) {
      warnings.push(...loaded.warnings);
      partialData = true;
    }

    seasons.push({
      leagueSeasonId: league.leagueSeasonId,
      season: league.season,
      name: league.name,
      status: league.status,
      totalRosters: league.totalRosters,
      previousLeagueSeasonId: league.previousLeagueSeasonId,
      role: isTip ? "requested" : "historical",
      isCurrentSeason,
      groupsLoaded: loaded.groupsLoaded,
      warnings: loaded.warnings,
      memberCount: loaded.members?.length ?? null,
      rosterCount: loaded.rosters?.length ?? null,
      matchupWeekCount: null,
      winnersBracketGames: null,
      losersBracketGames: null,
      draftCount: loaded.drafts?.length ?? null,
      transactionRoundCount: null,
    });

    if (loaded.members && loaded.rosters) {
      membershipInputs.push({
        season: league.season ?? "unknown",
        leagueSeasonId: league.leagueSeasonId,
        isTip,
        members: loaded.members,
        rosters: loaded.rosters,
      });
    }

    if (loaded.rosters) {
      rostersBySeason.set(league.leagueSeasonId, loaded.rosters);
    }

    if (isTip && loaded.rosters) {
      tipRosters = loaded.rosters;
    }

    if (loaded.drafts) drafts.push(...loaded.drafts);
    if (loaded.draftPicks) draftPicks.push(...loaded.draftPicks);
    if (loaded.draftTradedPicks) draftTradedPicks.push(...loaded.draftTradedPicks);
    if (loaded.leagueTradedPicks) leagueTradedPicks.push(...loaded.leagueTradedPicks);
  }

  const membership =
    membershipInputs.length > 0
      ? toMembershipDto(
          resolveLeagueMembership({
            leagueHistoryId: `history:${requestedLeagueId}`,
            requestedLeagueId: requestedLeagueId as LeagueSeasonId,
            seasons: membershipInputs,
          }),
        )
      : null;

  if (membership) warnings.push(...membership.warnings);

  const stats = memo.stats();

  return {
    requestedLeagueId,
    league: leagueCard,
    seasons,
    chronologicalLeagueSeasonIds: chronological.map((s) => s.leagueSeasonId),
    membership,
    tipRosters,
    rostersBySeason,
    drafts,
    draftPicks,
    draftTradedPicks,
    leagueTradedPicks,
    warnings: [...new Set(warnings)],
    partialData,
    requestSummary: {
      totalCalls: stats.totalCalls,
      uniqueKeys: stats.uniqueKeys,
      dedupedHits: stats.dedupedHits,
      entries: stats.entries,
    },
    chainStoppedReason: chain.chainStoppedReason,
  };
}
