import { available, partial } from "../../shared/domain/availability";
import type {
  Franchise,
  FranchiseSeasonLink,
  SeasonRoster,
} from "../../shared/domain/league";
import type {
  FranchiseId,
  LeagueHistoryId,
  LeagueSeasonId,
  ManagerId,
} from "../../shared/domain/ids";

export type SeasonRosterSlice = {
  season: string;
  leagueSeasonId: LeagueSeasonId;
  rosters: SeasonRoster[];
};

/**
 * Infer franchises by roster_slot continuity across linked seasons.
 * Owner replacement does not create a new franchise; managers stay separate.
 */
export function inferFranchisesFromRosterContinuity(
  slices: SeasonRosterSlice[],
  context: { leagueHistoryId: LeagueHistoryId },
): Franchise[] {
  if (slices.length === 0) return [];

  // Newest → oldest preferred for stable franchise ids keyed by tip season.
  const ordered = [...slices].sort((a, b) => b.season.localeCompare(a.season));
  const tip = ordered[0];
  const franchises: Franchise[] = [];

  for (const tipRoster of tip.rosters) {
    const seasons: FranchiseSeasonLink[] = [];
    let missingLink = false;

    for (const slice of ordered) {
      const match = slice.rosters.find((r) => r.rosterSlotId === tipRoster.rosterSlotId);
      if (!match) {
        missingLink = true;
        continue;
      }
      seasons.push({
        season: slice.season,
        leagueSeasonId: slice.leagueSeasonId,
        rosterSlotId: match.rosterSlotId,
        managerId: match.managerId,
      });
    }

    // Chronological for consumers: oldest → newest
    seasons.sort((a, b) => a.season.localeCompare(b.season));

    const franchiseId =
      `franchise:${context.leagueHistoryId}:slot:${tipRoster.rosterSlotId}` as FranchiseId;

    franchises.push({
      franchiseId,
      leagueHistoryId: context.leagueHistoryId,
      seasons,
      availability: missingLink
        ? partial(
            ["partial_historical_chain"],
            `Roster slot ${tipRoster.rosterSlotId} missing in one or more seasons`,
          )
        : available(),
    });
  }

  return franchises;
}

/** Manager seasons of ownership on a franchise — never merge across managerIds. */
export function managerTenuresOnFranchise(
  franchise: Franchise,
): Array<{ managerId: ManagerId; seasons: string[] }> {
  const byManager = new Map<ManagerId, string[]>();
  for (const link of franchise.seasons) {
    if (!link.managerId) continue;
    const list = byManager.get(link.managerId) ?? [];
    list.push(link.season);
    byManager.set(link.managerId, list);
  }
  return [...byManager.entries()].map(([managerId, seasons]) => ({
    managerId,
    seasons: [...seasons].sort(),
  }));
}
