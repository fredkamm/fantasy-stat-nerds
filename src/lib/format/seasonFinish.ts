import { recordGames } from "./record";

/** Shared finish copy for manager seasons and season standings. */
export type SeasonFinishInput = {
  championship: boolean;
  runnerUp: boolean;
  playoffAppearance: boolean;
  playoffField: boolean;
  isCurrentSeason: boolean;
  record: { wins: number; losses: number; ties?: number };
};

/**
 * Finish badge for a manager's season row.
 * Live labels (Upcoming / In season) only apply to the current NFL season —
 * Sleeper often leaves historical leagues as in_season, which is not trustworthy.
 */
export function seasonFinishLabel(row: SeasonFinishInput): string {
  if (row.championship) return "Champion";
  if (row.runnerUp) return "Second place";
  if (row.playoffAppearance) return "Playoffs";
  if (row.isCurrentSeason && !row.playoffField) {
    return recordGames(row.record) === 0 ? "Upcoming" : "In season";
  }
  return "Missed playoffs";
}

export function seasonFinishTone(
  row: SeasonFinishInput,
): "warning" | "info" | "success" | "neutral" {
  if (row.championship) return "warning";
  if (row.runnerUp) return "info";
  if (row.playoffAppearance) return "success";
  return "neutral";
}
