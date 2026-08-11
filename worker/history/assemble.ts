import type {
  AssembledLeagueHistoryResponse,
  AssembledSeasonSummary,
  HistoryEndpointGroup,
} from "../../shared/api/history";
import type { SleeperClient } from "../sleeper/client";
import { walkLeagueChain } from "./chain";
import { loadSeasonGroups } from "./groups";
import { RequestMemo } from "./memo";
import { createMemoizedSleeper } from "./memoizedClient";

export type AssembleLeagueHistoryOptions = {
  groups?: HistoryEndpointGroup[];
  /** Apply heavier groups only to the requested tip season when true. */
  heavyGroupsOnTipOnly?: boolean;
  concurrency?: number;
};

const HEAVY_GROUPS: HistoryEndpointGroup[] = [
  "matchupHistoryData",
  "playoffData",
  "draftData",
  "transactionHistoryData",
];

/**
 * Assemble connected historical seasons in memory for one Worker request.
 * Nothing is persisted — Sleeper remains the source of truth.
 */
export async function assembleLeagueHistory(
  client: SleeperClient,
  requestedLeagueId: string,
  options: AssembleLeagueHistoryOptions = {},
): Promise<AssembledLeagueHistoryResponse> {
  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);
  const groups = options.groups ?? ["leagueIdentityData", "settingsHistoryData"];
  const heavyOnTipOnly = options.heavyGroupsOnTipOnly ?? true;

  const chain = await walkLeagueChain(sleeper, requestedLeagueId);
  const nflState = await sleeper.getNflState().catch(() => null);
  const currentSeasonLabel = nflState?.league_season ?? nflState?.season ?? null;

  // Chronological: oldest → newest
  const chronological = [...chain.seasonsNewestFirst].reverse();
  const warnings = [...chain.warnings];
  let partialData = chain.partialData;

  const seasons: AssembledSeasonSummary[] = [];

  for (const [index, league] of chronological.entries()) {
    const isTip = league.leagueSeasonId === requestedLeagueId;
    const isCurrentSeason =
      currentSeasonLabel != null &&
      league.season != null &&
      league.season === currentSeasonLabel;

    const seasonGroups =
      heavyOnTipOnly && !isTip
        ? groups.filter((group) => !HEAVY_GROUPS.includes(group))
        : groups;

    const loaded = await loadSeasonGroups({
      sleeper,
      league,
      groups: seasonGroups,
      nflState,
      isCurrentSeason,
      concurrency: options.concurrency,
    });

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

    // Detect renamed leagues / roster-size changes across seasons (non-fatal).
    const previous = chronological[index - 1];
    if (previous?.name && league.name && previous.name !== league.name) {
      warnings.push(
        `League renamed across seasons: "${previous.name}" → "${league.name}".`,
      );
    }
    if (
      previous?.totalRosters != null &&
      league.totalRosters != null &&
      previous.totalRosters !== league.totalRosters
    ) {
      warnings.push(
        `Roster count changed ${previous.totalRosters} → ${league.totalRosters} between seasons ${previous.season ?? "?"} and ${league.season ?? "?"}.`,
      );
    }
  }

  const stats = memo.stats();

  return {
    leagueHistoryId: `history:${requestedLeagueId}`,
    requestedLeagueId,
    seasons,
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
