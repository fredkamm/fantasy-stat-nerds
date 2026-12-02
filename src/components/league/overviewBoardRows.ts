import type {
  FinishLeaderboardEntry,
  HighScoreLeaderboardEntry,
  OverviewSeasonResult,
  ScoringAverageEntry,
  WinsLeaderboardEntry,
} from "../../../shared/api/overview";
import { countLabel } from "../../lib/format/count";
import { formatRecord } from "../../lib/format/record";
import { formatSeasonSpan } from "../../lib/format/seasons";

export function winsRows(
  entries: WinsLeaderboardEntry[],
  detail: (entry: WinsLeaderboardEntry) => string,
) {
  return entries.map((entry) => ({
    ...entry,
    display: formatRecord(entry.record),
    detail: detail(entry),
  }));
}

export function finishRows(entries: FinishLeaderboardEntry[]) {
  return entries
    .filter((entry) => entry.value > 0)
    .map((entry) => ({
      ...entry,
      detail: formatSeasonSpan(entry.seasons) || undefined,
    }));
}

export function highScoreRows(entries: HighScoreLeaderboardEntry[]) {
  return entries.map((entry) => ({
    ...entry,
    display: entry.value.toFixed(1),
    detail: [entry.season, `Week ${entry.week}`].filter(Boolean).join(" · "),
  }));
}

export function seasonScoringRows(entries: ScoringAverageEntry[]) {
  return entries.map((entry) => ({
    ...entry,
    display: entry.value.toFixed(1),
    detail: countLabel(entry.seasons, "season"),
  }));
}

export type HistoryBoardRow = {
  season: string | null;
  latest: boolean;
  championName: string | null;
  runnerUpName: string | null;
  record: string | null;
};

export function historyRows(results: OverviewSeasonResult[]): HistoryBoardRow[] {
  return results
    .filter((entry) => entry.championName != null)
    .map((entry, index) => {
      const record = entry.championRecord ? formatRecord(entry.championRecord) : null;
      return {
        season: entry.season,
        latest: index === 0 && Boolean(entry.season),
        championName: entry.championName,
        runnerUpName: entry.runnerUpName,
        record: record && record !== "—" ? record : null,
      };
    });
}
