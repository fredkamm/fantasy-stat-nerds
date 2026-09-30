import type { Player } from "../../shared/domain/player";
import type { SleeperStatMap } from "../sleeper/schemas/week";
import type { TeamGame } from "./schedule";
import { projectedPoints } from "./projection";

/** Completed weeks from waiver_checker.USAGE_LOOKBACK. */
export const USAGE_LOOKBACK_WEEKS = 3;

/** Bench share must lead the starter by 5 percentage points. */
export const USAGE_SHARE_GAP = 0.05;

const SKILL_POSITIONS = new Set(["QB", "RB", "WR", "TE"]);

export type PriorWeek = {
  week: number;
  stats: SleeperStatMap;
  schedule: Map<string, TeamGame>;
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

/**
 * Average share of team week_usage at the player's position.
 * Weeks with no stat row, or a zero team total, are left out. No sample means no share.
 */
export function usageShares(
  players: ReadonlyMap<string, Player>,
  weeks: readonly SleeperStatMap[],
): Map<string, number> {
  const samples = new Map<string, number[]>();
  for (const week of weeks) {
    const totals = new Map<string, number>();
    const rows: Array<{ playerId: string; usage: number; key: string }> = [];
    for (const [playerId, row] of Object.entries(week)) {
      const player = players.get(playerId);
      const position = player?.position?.toUpperCase();
      const team = player?.team?.toUpperCase();
      if (!position || !team || !SKILL_POSITIONS.has(position)) continue;
      const usage = weekUsage(position, row);
      const key = `${team}:${position}`;
      totals.set(key, (totals.get(key) ?? 0) + usage);
      rows.push({ playerId, usage, key });
    }
    for (const row of rows) {
      const total = totals.get(row.key) ?? 0;
      if (total <= 0) continue;
      const list = samples.get(row.playerId) ?? [];
      list.push(row.usage / total);
      samples.set(row.playerId, list);
    }
  }

  const averages = new Map<string, number>();
  for (const [playerId, list] of samples) {
    if (list.length === 0) continue;
    averages.set(playerId, list.reduce((sum, value) => sum + value, 0) / list.length);
  }
  return averages;
}

export function isUsageUp(
  benchShare: number | undefined,
  starterShare: number | undefined,
): boolean {
  if (benchShare == null || starterShare == null) return false;
  return benchShare - starterShare >= USAGE_SHARE_GAP;
}

/** Opponent is in the top third of defenses with points allowed to this position. */
export function isSoftMatchup(
  opponent: string | null,
  position: string | null,
  allowed: ReadonlyMap<string, ReadonlyMap<string, number>>,
): boolean {
  if (!opponent || !position) return false;
  const key = position.toUpperCase();
  const rows: Array<[string, number]> = [];
  for (const [defense, byPosition] of allowed) {
    const points = byPosition.get(key);
    if (points == null) continue;
    rows.push([defense, points]);
  }
  const mine = rows.find(([defense]) => defense === opponent.toUpperCase());
  if (!mine) return false;
  rows.sort((a, b) => b[1] - a[1]);
  const cutoff = rows[Math.ceil(rows.length / 3) - 1]?.[1];
  if (cutoff == null) return false;
  return mine[1] >= cutoff;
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
