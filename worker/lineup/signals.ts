import type { Player } from "../../shared/domain/player";
import type { TeamGame } from "./schedule";
import { projectedPoints } from "./projection";

/** Completed weeks averaged by waiver_checker.recent_usage. */
export const USAGE_LOOKBACK_WEEKS = 3;

/**
 * Minimum usage change that means "Usage up".
 * Null until that rule is defined, so the chip never fires.
 */
export const USAGE_MIN_CHANGE: number | null = null;

/**
 * How many completed weeks of points-allowed count, and what rank is "soft".
 * Null until that rule is defined, so the chip never fires.
 */
export const SOFT_MATCHUP_WEEKS: number | null = null;
export const SOFT_MATCHUP_RANK_CUTOFF: number | null = null;

export type WeekStatMap = Record<string, Record<string, unknown>>;

export type PriorWeek = {
  stats: WeekStatMap;
  schedule: ReadonlyMap<string, TeamGame>;
};

export function weekUsage(
  position: string | null,
  row: Record<string, unknown> | undefined,
): number {
  if (!row || !position) return 0;
  const pos = position.toUpperCase();
  const num = (key: string) => {
    const value = row[key];
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
  };
  if (pos === "QB") return num("pass_att");
  if (pos === "RB") return num("rush_att") + 0.5 * num("rec_tgt");
  if (pos === "WR" || pos === "TE") return num("rec_tgt");
  return 0;
}

/** Average opportunity over the provided completed weeks. Null when there is no sample. */
export function recentUsage(
  playerId: string,
  position: string | null,
  weeks: readonly WeekStatMap[],
): number | null {
  if (!position || !["QB", "RB", "WR", "TE"].includes(position.toUpperCase()))
    return null;
  const samples: number[] = [];
  for (const week of weeks) {
    const row = week[playerId];
    if (!row) continue;
    samples.push(weekUsage(position, row));
  }
  if (samples.length === 0) return null;
  return samples.reduce((sum, value) => sum + value, 0) / samples.length;
}

/**
 * Fantasy points each defense allowed to each position, scored with this league's settings.
 * Keyed by defense abbr, then position.
 */
export function pointsAllowedByDefense(
  players: ReadonlyMap<string, Player>,
  scoring: Record<string, unknown> | null,
  weeks: readonly PriorWeek[],
): Map<string, Map<string, number>> {
  const totals = new Map<string, Map<string, number>>();
  for (const week of weeks) {
    for (const [playerId, row] of Object.entries(week.stats)) {
      const player = players.get(playerId);
      const team = player?.team?.toUpperCase();
      const position = player?.position?.toUpperCase();
      if (!team || !position) continue;
      const game = week.schedule.get(team);
      if (!game) continue;
      const points = projectedPoints(row, scoring, position);
      if (points == null) continue;
      const byPosition = totals.get(game.opponent) ?? new Map<string, number>();
      byPosition.set(position, (byPosition.get(position) ?? 0) + points);
      totals.set(game.opponent, byPosition);
    }
  }
  return totals;
}
