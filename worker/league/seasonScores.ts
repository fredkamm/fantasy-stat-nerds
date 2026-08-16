import type { NormalizedMatchup } from "../../shared/domain/matchup";

export type RosterOwners = Map<number, { managerId: string | null; franchiseId: string | null }>;

export function scoreValue(entry: NormalizedMatchup["home"]): number | null {
  if (!entry || entry.points.kind !== "value") return null;
  return entry.points.value;
}

export function scoreMargin(matchup: NormalizedMatchup): number | null {
  const home = scoreValue(matchup.home);
  const away = scoreValue(matchup.away);
  return home != null && away != null ? Math.abs(home - away) : null;
}

export function rosterOwnerMap(matchups: NormalizedMatchup[]): RosterOwners {
  const map: RosterOwners = new Map();
  for (const matchup of matchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (!side || side.rosterSlotId < 0) continue;
      if (!map.has(side.rosterSlotId)) {
        map.set(side.rosterSlotId, {
          managerId: side.managerId,
          franchiseId: side.franchiseId,
        });
      }
    }
  }
  return map;
}

export function seasonMatchupPath(
  tipLeagueId: string,
  seasonLabel: string | null,
  leagueSeasonId: string,
  week: number,
  matchupPairId: number | null,
): string {
  const segment = seasonLabel ?? leagueSeasonId;
  const base = `/leagues/${tipLeagueId}/seasons/${segment}`;
  if (matchupPairId != null) return `${base}/matchups/${week}/${matchupPairId}`;
  return base;
}
