const SKIP_PROJ_STATS = new Set(["gp"]);

const POSITION_REC_BONUS: Record<string, string> = {
  TE: "bonus_rec_te",
  WR: "bonus_rec_wr",
  RB: "bonus_rec_rb",
};

function asNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

/** Round to the 0.1 the UI shows. Comparisons use this, not the raw float. */
export function roundPoints(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Port of projected_points in docs/sleeper/sleeper.py.
 * Scoring weights over the stat line, then the TE/WR/RB reception bonus,
 * then pts_ppr / pts_half_ppr / pts_std.
 */
export function projectedPoints(
  stats: Record<string, unknown> | null | undefined,
  scoring: Record<string, unknown> | null | undefined,
  position: string | null,
): number | null {
  if (!stats || Object.keys(stats).length === 0) return null;
  const weights = scoring ?? {};
  let total = 0;
  let usedStat = false;

  for (const [stat, raw] of Object.entries(stats)) {
    if (
      SKIP_PROJ_STATS.has(stat) ||
      stat.startsWith("pts_") ||
      stat.startsWith("adp") ||
      stat.startsWith("pos_adp") ||
      stat.startsWith("pos_rank")
    ) {
      continue;
    }
    const value = asNumber(raw);
    const weight = asNumber(weights[stat]);
    if (value == null || weight == null) continue;
    total += weight * value;
    usedStat = true;
  }

  const rec = asNumber(stats.rec);
  const bonusKey = position ? POSITION_REC_BONUS[position.toUpperCase()] : undefined;
  const bonus = bonusKey ? asNumber(weights[bonusKey]) : null;
  if (bonusKey && rec != null && bonus != null && asNumber(stats[bonusKey]) == null) {
    total += bonus * rec;
    usedStat = true;
  }

  if (usedStat) return total;

  const recWeight = asNumber(weights.rec);
  if (recWeight != null && recWeight >= 0.75) return asNumber(stats.pts_ppr);
  if (recWeight != null && recWeight >= 0.25) return asNumber(stats.pts_half_ppr);
  return asNumber(stats.pts_std) ?? asNumber(stats.pts_ppr);
}
