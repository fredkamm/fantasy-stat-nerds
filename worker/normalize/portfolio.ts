import { available, missingValue, partial } from "../../shared/domain/availability";
import type { SeasonRoster } from "../../shared/domain/league";
import type { PlayerShare, UserPortfolio } from "../../shared/domain/stats";
import type { ManagerId, PlayerId } from "../../shared/domain/ids";
import type { Player } from "../../shared/domain/player";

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

/** Empty career stats shell — calculators fill MaybeValue fields later. */
export function emptyManagerCareerStats(managerId: ManagerId) {
  return {
    managerId,
    regularSeason: {
      wins: missingValue<number>("unavailable_source", "Not calculated yet"),
      losses: missingValue<number>("unavailable_source", "Not calculated yet"),
      ties: missingValue<number>("unavailable_source", "Not calculated yet"),
    },
    pointsFor: missingValue<number>("unavailable_source", "Not calculated yet"),
    pointsAgainst: missingValue<number>("unavailable_source", "Not calculated yet"),
    seasonsPlayed: missingValue<number>("unavailable_source", "Not calculated yet"),
    availability: partial(["unavailable_source"], "Calculation foundation only"),
  };
}
