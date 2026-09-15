import type { LeagueSeason } from "../../shared/domain/league";
import { normalizeLeague } from "../normalize";
import { SleeperError } from "../sleeper/errors";
import { isUsablePreviousLeagueId, MAX_LEAGUE_CHAIN_LENGTH } from "./bounds";
import type { MemoizedSleeper } from "./memoizedClient";

export type ChainWalkResult = {
  /** Newest → oldest as discovered, then reversed to chronological elsewhere. */
  seasonsNewestFirst: LeagueSeason[];
  warnings: string[];
  chainStoppedReason: string | null;
  partialData: boolean;
};

/**
 * Walk previous_league_id from the selected league.
 * Critical: tip league must resolve. Older failures stop the walk but keep newer seasons.
 */
export async function walkLeagueChain(
  sleeper: MemoizedSleeper,
  requestedLeagueId: string,
): Promise<ChainWalkResult> {
  const visited = new Set<string>();
  const seasonsNewestFirst: LeagueSeason[] = [];
  const warnings: string[] = [];
  let chainStoppedReason: string | null = null;
  let partialData = false;

  let cursorId: string | null = requestedLeagueId.trim();

  while (cursorId) {
    if (visited.has(cursorId)) {
      warnings.push(`Cycle detected at league_id ${cursorId}; stopping chain walk.`);
      chainStoppedReason = "cycle";
      partialData = true;
      break;
    }
    if (seasonsNewestFirst.length >= MAX_LEAGUE_CHAIN_LENGTH) {
      warnings.push(
        `Reached safe maximum chain length (${MAX_LEAGUE_CHAIN_LENGTH}); stopping.`,
      );
      chainStoppedReason = "max_length";
      partialData = true;
      break;
    }

    visited.add(cursorId);

    try {
      const dto = await sleeper.getLeague(cursorId);
      const season = normalizeLeague(dto);
      if (!season.leagueSeasonId) {
        warnings.push(`League ${cursorId} missing league_id after normalize.`);
        chainStoppedReason = "invalid_league";
        partialData = true;
        break;
      }
      seasonsNewestFirst.push(season);
      cursorId = isUsablePreviousLeagueId(season.previousLeagueSeasonId)
        ? season.previousLeagueSeasonId
        : null;
      if (!cursorId) {
        chainStoppedReason =
          seasonsNewestFirst.length === 1 ? "single_season" : "end_of_chain";
      }
    } catch (error) {
      const message =
        error instanceof SleeperError
          ? `${error.code}: ${error.message}`
          : error instanceof Error
            ? error.message
            : "Unknown league fetch failure";

      if (seasonsNewestFirst.length === 0) {
        throw error;
      }

      warnings.push(
        `Stopped historical walk before ${cursorId} (${message}). Newer seasons retained.`,
      );
      chainStoppedReason = "previous_unavailable";
      partialData = true;
      break;
    }
  }

  return {
    seasonsNewestFirst,
    warnings,
    chainStoppedReason,
    partialData,
  };
}
