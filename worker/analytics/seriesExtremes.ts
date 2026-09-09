import { DEFAULT_MIN_RIVALRY_MEETINGS } from "./rivalry";

/** Minimal sample for best / worst series selection. */
export type SeriesExtremeSample = {
  managerBId: string;
  games: number;
  winsForA: number;
  winsForB: number;
  ties: number;
};

function winRate(series: SeriesExtremeSample): number {
  if (series.games <= 0) return 0;
  return (series.winsForA + 0.5 * series.ties) / series.games;
}

function compareBest(a: SeriesExtremeSample, b: SeriesExtremeSample): number {
  const rate = winRate(b) - winRate(a);
  if (rate !== 0) return rate;
  if (b.games !== a.games) return b.games - a.games;
  return b.winsForA - b.winsForB - (a.winsForA - a.winsForB);
}

function compareWorst(a: SeriesExtremeSample, b: SeriesExtremeSample): number {
  const rate = winRate(a) - winRate(b);
  if (rate !== 0) return rate;
  if (b.games !== a.games) return b.games - a.games;
  return a.winsForA - a.winsForB - (b.winsForA - b.winsForB);
}

/**
 * Best / worst regular-season series for a manager. Needs a real sample so 1-0
 * does not beat 10-2. Returns nulls when nobody reaches `minGames`.
 */
export function pickSeriesExtremes<T extends SeriesExtremeSample>(
  series: T[],
  minGames = DEFAULT_MIN_RIVALRY_MEETINGS,
): { bestRecord: T | null; worstRecord: T | null } {
  const qualified = series.filter((row) => row.games >= minGames);
  if (qualified.length === 0) {
    return { bestRecord: null, worstRecord: null };
  }

  const bestRecord = [...qualified].sort(compareBest)[0] ?? null;
  const worstRecord = [...qualified].sort(compareWorst)[0] ?? null;
  return { bestRecord, worstRecord };
}
