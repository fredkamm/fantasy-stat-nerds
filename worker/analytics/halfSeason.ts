import type { NormalizedMatchup } from "../../shared/domain/matchup";

/** Fixed first-half window: weeks 1-7. */
export const FIRST_HALF_START_WEEK = 1;
export const FIRST_HALF_END_WEEK = 7;
/** Second half starts at week 8 and runs through the week before playoffs. */
export const SECOND_HALF_START_WEEK = 8;

export type WeekRangeTopScorer = {
  managerId: string | null;
  rosterSlotId: number | null;
  points: number;
  fromWeek: number;
  toWeek: number;
};

function lastRegularSeasonWeek(matchups: NormalizedMatchup[]): number | null {
  let lastRegular = 0;
  for (const matchup of matchups) {
    if (matchup.stage === "regular") {
      lastRegular = Math.max(lastRegular, matchup.week);
    }
  }
  return lastRegular > 0 ? lastRegular : null;
}

/**
 * Inclusive end of the 2nd-half window: the week before playoffs.
 * Prefer Sleeper `playoff_week_start`; fall back to loaded regular weeks.
 */
export function secondHalfEndWeek(
  matchups: NormalizedMatchup[],
  playoffWeekStart?: number | null,
): number | null {
  if (playoffWeekStart != null && Number.isFinite(playoffWeekStart)) {
    const end = Math.trunc(playoffWeekStart) - 1;
    return end >= SECOND_HALF_START_WEEK ? end : null;
  }
  const lastRegular = lastRegularSeasonWeek(matchups);
  return lastRegular != null && lastRegular >= SECOND_HALF_START_WEEK
    ? lastRegular
    : null;
}

export function computeTopScorerInWeekRange(
  matchups: NormalizedMatchup[],
  fromWeek: number,
  toWeek: number,
): WeekRangeTopScorer | null {
  if (fromWeek > toWeek) return null;

  const totals = new Map<string, WeekRangeTopScorer>();
  for (const matchup of matchups) {
    if (!matchup.countsAsGame || matchup.stage !== "regular") continue;
    if (matchup.week < fromWeek || matchup.week > toWeek) continue;
    for (const side of [matchup.home, matchup.away]) {
      if (!side || side.points.kind !== "value") continue;
      const key = side.managerId ?? `roster:${side.rosterSlotId}`;
      const prev = totals.get(key);
      if (prev) {
        prev.points += side.points.value;
      } else {
        totals.set(key, {
          managerId: side.managerId,
          rosterSlotId: side.rosterSlotId,
          points: side.points.value,
          fromWeek,
          toWeek,
        });
      }
    }
  }

  let best: WeekRangeTopScorer | null = null;
  for (const row of totals.values()) {
    if (row.points <= 0) continue;
    if (
      best == null ||
      row.points > best.points ||
      (row.points === best.points && (row.managerId ?? "") < (best.managerId ?? ""))
    ) {
      best = row;
    }
  }
  return best;
}
