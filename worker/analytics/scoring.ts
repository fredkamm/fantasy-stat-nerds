import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { iterCountableSides, sidesForManager } from "./sides";

export type SingleGameScore = {
  managerId: string;
  score: number;
  week: number;
  season: string | null;
};

export function topSingleGameScores(
  matchups: NormalizedMatchup[],
  limit = 10,
): SingleGameScore[] {
  const rows: SingleGameScore[] = [];
  for (const side of iterCountableSides(matchups)) {
    if (!side.entry.managerId) continue;
    rows.push({
      managerId: side.entry.managerId,
      score: side.score,
      week: side.matchup.week,
      season: side.matchup.season,
    });
  }
  rows.sort(
    (a, b) =>
      b.score - a.score ||
      (b.season ?? "").localeCompare(a.season ?? "") ||
      b.week - a.week,
  );
  return rows.slice(0, limit);
}

export type SeasonScoringAverage = {
  average: number;
  seasons: number;
};

/** Mean regular-season points for across seasons that actually have H2H games. */
export function averageSeasonPointsFor(
  matchups: NormalizedMatchup[],
  managerId: string,
  options?: { skipLeagueSeasonIds?: ReadonlySet<string> },
): SeasonScoringAverage | null {
  const bySeason = new Map<string, number>();
  for (const side of sidesForManager(matchups, managerId)) {
    if (side.stage !== "regular") continue;
    if (options?.skipLeagueSeasonIds?.has(side.matchup.leagueSeasonId)) continue;
    bySeason.set(
      side.matchup.leagueSeasonId,
      (bySeason.get(side.matchup.leagueSeasonId) ?? 0) + side.score,
    );
  }
  if (bySeason.size === 0) return null;
  let total = 0;
  for (const points of bySeason.values()) total += points;
  return { average: total / bySeason.size, seasons: bySeason.size };
}
