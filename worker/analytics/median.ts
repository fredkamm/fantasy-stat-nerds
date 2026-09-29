import type { NormalizedMatchup } from "../../shared/domain/matchup";
import type { RecordLine } from "../../shared/domain/stats";
import { sleeperPoints } from "../normalize/points";
import { entryHasRecordedScore } from "../normalize/matchup";

export type MedianRecord = {
  wins: Record<string, number>;
  losses: Record<string, number>;
  ties: Record<string, number>;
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
 * Extra regular-season result vs the weekly league median.
 * Every scored roster counts in the field (byes and unpaired sides included).
 * Seasons without `league_average_match` contribute nothing.
 */
export function computeMedianWins(
  matchups: NormalizedMatchup[],
  leagueAverageMatchBySeason: ReadonlyMap<string, boolean>,
): MedianRecord {
  const wins: Record<string, number> = {};
  const losses: Record<string, number> = {};
  const ties: Record<string, number> = {};
  const seasonIds = new Map<string, Set<string>>();
  const weeks = new Map<
    string,
    {
      leagueSeasonId: string;
      skip: boolean;
      /** True once any regular-season game in the week is final. */
      final: boolean;
      scores: Map<number, { points: number; managerId: string | null }>;
    }
  >();

  for (const matchup of matchups) {
    if (!leagueAverageMatchBySeason.get(matchup.leagueSeasonId)) continue;

    const key = `${matchup.leagueSeasonId}|${matchup.week}`;
    const week = weeks.get(key) ?? {
      leagueSeasonId: matchup.leagueSeasonId,
      skip: false,
      final: false,
      scores: new Map(),
    };

    if (matchup.stage === "playoffs" || matchup.stage === "consolation") {
      week.skip = true;
      weeks.set(key, week);
      continue;
    }
    if (matchup.stage !== "regular") {
      weeks.set(key, week);
      continue;
    }

    if (matchup.countsAsGame) week.final = true;
    addMedianSide(week.scores, matchup.home);
    addMedianSide(week.scores, matchup.away);
    weeks.set(key, week);
  }

  for (const week of weeks.values()) {
    if (week.skip || !week.final || week.scores.size === 0) continue;
    const median = medianOf([...week.scores.values()].map((row) => row.points));
    if (median == null) continue;
    const medianScore = sleeperPoints(median);

    for (const row of week.scores.values()) {
      if (!row.managerId) continue;
      const score = sleeperPoints(row.points);
      if (score > medianScore) {
        wins[row.managerId] = (wins[row.managerId] ?? 0) + 1;
      } else if (score < medianScore) {
        losses[row.managerId] = (losses[row.managerId] ?? 0) + 1;
      } else {
        ties[row.managerId] = (ties[row.managerId] ?? 0) + 1;
      }
      const seasons = seasonIds.get(row.managerId) ?? new Set<string>();
      seasons.add(week.leagueSeasonId);
      seasonIds.set(row.managerId, seasons);
    }
  }

  const seasons: Record<string, number> = {};
  for (const [managerId, ids] of seasonIds) {
    seasons[managerId] = ids.size;
  }

  return { wins, losses, ties, seasons };
}

/** Null when this season does not use league median. */
export function computeSeasonMedianWins(
  matchups: NormalizedMatchup[],
  leagueAverageMatchBySeason: ReadonlyMap<string, boolean>,
  leagueSeasonId: string,
): MedianRecord | null {
  if (leagueAverageMatchBySeason.get(leagueSeasonId) !== true) return null;
  return computeMedianWins(matchups, leagueAverageMatchBySeason);
}

export function recordFromMedian(
  median: MedianRecord | null | undefined,
  managerId: string,
): RecordLine | null {
  if (!median) return null;
  return {
    wins: median.wins[managerId] ?? 0,
    losses: median.losses[managerId] ?? 0,
    ties: median.ties[managerId] ?? 0,
  };
}

function addMedianSide(
  scores: Map<number, { points: number; managerId: string | null }>,
  side: NormalizedMatchup["home"],
): void {
  if (!side || side.points.kind !== "value") return;
  if (!entryHasRecordedScore(side)) return;
  scores.set(side.rosterSlotId, {
    points: side.points.value,
    managerId: side.managerId,
  });
}
