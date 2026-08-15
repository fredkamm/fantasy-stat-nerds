import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";

/**
 * Finish badge for a manager's season row.
 * Live labels (Upcoming / In season) only apply to the current NFL season —
 * Sleeper often leaves historical leagues as in_season, which is not trustworthy.
 */
export function seasonFinishLabel(row: ManagerSeasonRow): string {
  if (row.championship) return "Champion";
  if (row.runnerUp) return "Second place";
  if (row.playoffAppearance) return "Playoffs";
  if (row.isCurrentSeason && !row.playoffField) {
    const games = row.record.wins + row.record.losses + row.record.ties;
    return games === 0 ? "Upcoming" : "In season";
  }
  return "Missed playoffs";
}

export function seasonFinishTone(
  row: ManagerSeasonRow,
): "warning" | "info" | "success" | "neutral" {
  if (row.championship) return "warning";
  if (row.runnerUp) return "info";
  if (row.playoffAppearance) return "success";
  return "neutral";
}
