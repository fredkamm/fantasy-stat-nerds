import type { NormalizedMatchup } from "../../shared/domain/matchup";

export type MedianRecord = {
  wins: Record<string, number>;
  /** Seasons with at least one regular-season week scored against the median. */
  seasons: Record<string, number>;
};

/**
 * Sleeper league median: average of the two middle scores when the field is even,
 * otherwise the single middle score. Regular-season weeks only.
 * https://support.sleeper.com/en/articles/3971690-extra-game-each-week-against-league-median
 */
export function medianOf(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Extra regular-season wins vs the weekly league median.
 * Seasons without `league_average_match` contribute nothing.
 */
export function computeMedianWins(
  matchups: NormalizedMatchup[],
  leagueAverageMatchBySeason: ReadonlyMap<string, boolean>,
): MedianRecord {
  const wins: Record<string, number> = {};
  const seasonIds = new Map<string, Set<string>>();
  const weeks = new Map<string, { leagueSeasonId: string; scores: Map<string, number> }>();

  for (const matchup of matchups) {
    if (!leagueAverageMatchBySeason.get(matchup.leagueSeasonId)) continue;
    if (matchup.stage !== "regular" || !matchup.countsAsGame) continue;
    if (!matchup.home || !matchup.away) continue;
    if (matchup.home.points.kind !== "value" || matchup.away.points.kind !== "value") continue;

    const key = `${matchup.leagueSeasonId}|${matchup.week}`;
    const week = weeks.get(key) ?? {
      leagueSeasonId: matchup.leagueSeasonId,
      scores: new Map<string, number>(),
    };
    if (matchup.home.managerId) {
      week.scores.set(matchup.home.managerId, matchup.home.points.value);
    }
    if (matchup.away.managerId) {
      week.scores.set(matchup.away.managerId, matchup.away.points.value);
    }
    weeks.set(key, week);
  }

  for (const week of weeks.values()) {
    const median = medianOf([...week.scores.values()]);
    if (median == null) continue;
    for (const [managerId, score] of week.scores) {
      if (score > median) {
        wins[managerId] = (wins[managerId] ?? 0) + 1;
      }
      const seasons = seasonIds.get(managerId) ?? new Set<string>();
      seasons.add(week.leagueSeasonId);
      seasonIds.set(managerId, seasons);
    }
  }

  const seasons: Record<string, number> = {};
  for (const [managerId, ids] of seasonIds) {
    seasons[managerId] = ids.size;
  }

  return { wins, seasons };
}
