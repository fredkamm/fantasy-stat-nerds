import { available, partial } from "../../shared/domain/availability";
import type { ManagerCareerStats } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import type { Player } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import type { PlayerShare, UserPortfolio } from "../../shared/domain/stats";

/**
 * Lightweight portfolio foundation: count player appearances across provided
 * season rosters for one manager. Full analytics land in later phases.
 */
export function buildUserPortfolio(input: {
  managerId: ManagerId;
  rosters: SeasonRoster[];
  playersById?: ReadonlyMap<PlayerId, Player>;
}): UserPortfolio {
  const shares = new Map<
    PlayerId,
    { count: number; leagueSeasonIds: Set<string>; positions: Set<string> }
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
    for (const playerId of roster.playerIds) {
      const entry = shares.get(playerId) ?? {
        count: 0,
        leagueSeasonIds: new Set<string>(),
        positions: new Set<string>(),
      };
      entry.count += 1;
      entry.leagueSeasonIds.add(roster.leagueSeasonId);
      const position = input.playersById?.get(playerId)?.position;
      if (position) entry.positions.add(position);
      shares.set(playerId, entry);
    }
  }

  const playerShares: PlayerShare[] = [...shares.entries()].map(([playerId, data]) => ({
    playerId,
    shareCount: data.count,
    leagueSeasonIds: [...data.leagueSeasonIds],
    positions: [...data.positions],
  }));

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
    pointsPerGame: null,
    averageMargin: null,
    availability: partial(["unavailable_source"], "Calculation foundation only"),
  };
}
