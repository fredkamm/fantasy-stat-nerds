import { available, partial } from "../../shared/domain/availability";
import type { ManagerCareerStats } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId, PlayerId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import type { Player } from "../../shared/domain/player";
import type { PlayerShare, UserPortfolio } from "../../shared/domain/stats";

export type BuildUserPortfolioInput = {
  managerId: ManagerId;
  /** Rosters from leagues that successfully loaded (current season only). */
  rosters: SeasonRoster[];
  playersById?: ReadonlyMap<PlayerId, Player>;
  /**
   * Denominator for portfolio percentage — typically leagues discovered for the user.
   * Missing/failed leagues stay in the denominator so gaps are not treated as zero ownership.
   */
  leaguesInScope: number;
};

/**
 * Current-roster portfolio: one share = one league where the manager owns the player.
 * Deduplicates player ids within a single league. Not historical ownership.
 */
export function buildUserPortfolio(input: BuildUserPortfolioInput): UserPortfolio {
  const shares = new Map<
    PlayerId,
    { leagueSeasonIds: Set<string>; positions: Set<string> }
  >();

  const owned = input.rosters.filter((roster) => roster.managerId === input.managerId);
  if (owned.length === 0) {
    return {
      managerId: input.managerId,
      shares: [],
      availability: partial(["unavailable_source"], "No rosters for manager in provided set"),
    };
  }

  for (const roster of owned) {
    const uniqueIds = new Set(roster.playerIds);
    for (const playerId of uniqueIds) {
      const entry = shares.get(playerId) ?? {
        leagueSeasonIds: new Set<string>(),
        positions: new Set<string>(),
      };
      entry.leagueSeasonIds.add(roster.leagueSeasonId);
      const position = input.playersById?.get(playerId)?.position;
      if (position) entry.positions.add(position);
      shares.set(playerId, entry);
    }
  }

  const denominator = input.leaguesInScope;
  const playerShares: PlayerShare[] = [...shares.entries()].map(([playerId, data]) => {
    const shareCount = data.leagueSeasonIds.size;
    return {
      playerId,
      shareCount,
      leagueSeasonIds: [...data.leagueSeasonIds],
      positions: [...data.positions],
      portfolioPercentage: denominator > 0 ? shareCount / denominator : null,
    };
  });

  playerShares.sort((a, b) => {
    if (b.shareCount !== a.shareCount) return b.shareCount - a.shareCount;
    return a.playerId.localeCompare(b.playerId);
  });

  return {
    managerId: input.managerId,
    shares: playerShares,
    availability: available(),
  };
}

/** Empty career stats shell — calculators fill fields later. */
export function emptyManagerCareerStats(managerId: ManagerId): ManagerCareerStats {
  return {
    managerId,
    games: 0,
    wins: 0,
    losses: 0,
    ties: 0,
    winningPercentage: null,
    regularSeason: emptyRecord(),
    playoff: emptyRecord(),
    consolation: emptyRecord(),
    pointsFor: 0,
    pointsAgainst: 0,
    regularSeasonPointsFor: 0,
    regularSeasonPointsAgainst: 0,
    pointsPerGame: null,
    averageMargin: null,
    availability: partial(["unavailable_source"], "Calculation foundation only"),
  };
}
