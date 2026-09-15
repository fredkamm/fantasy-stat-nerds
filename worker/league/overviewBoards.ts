import type {
  ChampionPreview,
  FinishLeaderboardEntry,
  HighScoreLeaderboardEntry,
  ScoringAverageEntry,
  WinsLeaderboardEntry,
} from "../../shared/api/overview";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { emptyRecord } from "../../shared/domain/stats";
import {
  averageSeasonPointsFor,
  computeManagerSeasonStats,
  topSingleGameScores,
} from "../analytics";
import type { ManagerStatSheet } from "../analytics/statSheet";

type Labels = { displayName: string | null; username: string | null };

export function buildOverviewLeaderboards({
  sheets,
  currentManagerIds,
  allMatchups,
  inProgressSeasonIds,
  leagueMedianEnabled,
  labelFor,
}: {
  sheets: Map<string, ManagerStatSheet>;
  currentManagerIds: string[];
  allMatchups: NormalizedMatchup[];
  inProgressSeasonIds: ReadonlySet<string>;
  leagueMedianEnabled: boolean;
  labelFor: (managerId: string) => Labels;
}): {
  championships: FinishLeaderboardEntry[];
  runnerUps: FinishLeaderboardEntry[];
  careerWins: WinsLeaderboardEntry[];
  medianWins: WinsLeaderboardEntry[];
  playoffWins: WinsLeaderboardEntry[];
  playoffLosses: WinsLeaderboardEntry[];
  highestScores: HighScoreLeaderboardEntry[];
  seasonScoring: ScoringAverageEntry[];
} {
  const currentWinsBoard = (
    valueFor: (sheet: ManagerStatSheet | undefined) => number,
    recordFor: (sheet: ManagerStatSheet | undefined) => {
      wins: number;
      losses: number;
      ties: number;
    },
    seasonsFor: (sheet: ManagerStatSheet | undefined) => number,
  ): WinsLeaderboardEntry[] =>
    currentManagerIds
      .map((managerId) => {
        const sheet = sheets.get(managerId);
        return {
          managerId,
          value: valueFor(sheet),
          record: recordFor(sheet),
          seasons: seasonsFor(sheet),
          playoffAppearances: sheet?.playoffAppearances ?? 0,
          ...labelFor(managerId),
        };
      })
      .sort((a, b) => b.value - a.value || a.managerId.localeCompare(b.managerId));

  return {
    championships: finishBoard(sheets, "championships", labelFor),
    runnerUps: finishBoard(sheets, "runnerUps", labelFor),
    careerWins: currentWinsBoard(
      (sheet) => sheet?.h2h.wins ?? 0,
      (sheet) => sheet?.h2h ?? emptyRecord(),
      (sheet) => sheet?.seasonsParticipated ?? 0,
    ),
    medianWins: leagueMedianEnabled
      ? currentWinsBoard(
          (sheet) => sheet?.median?.wins ?? 0,
          (sheet) => sheet?.median ?? emptyRecord(),
          (sheet) => sheet?.medianSeasons ?? 0,
        )
      : [],
    playoffWins: currentWinsBoard(
      (sheet) => sheet?.playoff.wins ?? 0,
      (sheet) => sheet?.playoff ?? emptyRecord(),
      (sheet) => sheet?.seasonsParticipated ?? 0,
    ),
    playoffLosses: currentWinsBoard(
      (sheet) => sheet?.playoff.losses ?? 0,
      (sheet) => sheet?.playoff ?? emptyRecord(),
      (sheet) => sheet?.seasonsParticipated ?? 0,
    ),
    highestScores: topSingleGameScores(allMatchups, 10).map((row) => ({
      managerId: row.managerId,
      value: row.score,
      week: row.week,
      season: row.season,
      ...labelFor(row.managerId),
    })),
    seasonScoring: currentManagerIds
      .map((managerId): ScoringAverageEntry | null => {
        const scored =
          averageSeasonPointsFor(allMatchups, managerId, {
            skipLeagueSeasonIds: inProgressSeasonIds,
          }) ?? averageSeasonPointsFor(allMatchups, managerId);
        if (!scored) return null;
        return {
          managerId,
          value: scored.average,
          seasons: scored.seasons,
          ...labelFor(managerId),
        };
      })
      .filter((row): row is ScoringAverageEntry => row != null)
      .sort((a, b) => b.value - a.value || a.managerId.localeCompare(b.managerId)),
  };
}

function finishBoard(
  sheets: Map<string, ManagerStatSheet>,
  kind: "championships" | "runnerUps",
  labelFor: (managerId: string) => Labels,
): FinishLeaderboardEntry[] {
  return [...sheets.entries()]
    .map(([managerId, sheet]) => {
      const value =
        kind === "championships" ? sheet.championships : sheet.runnerUpFinishes;
      const seasons =
        kind === "championships" ? sheet.championshipSeasons : sheet.runnerUpSeasons;
      return {
        managerId,
        value,
        championships: sheet.championships,
        runnerUpFinishes: sheet.runnerUpFinishes,
        seasons: [...seasons].sort((a, b) => b.localeCompare(a)),
        ...labelFor(managerId),
      };
    })
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value || a.managerId.localeCompare(b.managerId));
}

export function findLatestFinish(
  chronologicalIds: string[],
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>,
  matchups: NormalizedMatchup[],
  labelFor: (id: string) => Labels,
  kind: "championship" | "runnerUp",
): ChampionPreview | null {
  for (const leagueSeasonId of [...chronologicalIds].reverse()) {
    const bracket = winnersBracketBySeason.get(leagueSeasonId);
    if (!bracket || bracket.length === 0) continue;
    const seasonMatchups = matchups.filter((m) => m.leagueSeasonId === leagueSeasonId);
    const managerIds = new Set<string>();
    for (const matchup of seasonMatchups) {
      if (matchup.home?.managerId) managerIds.add(matchup.home.managerId);
      if (matchup.away?.managerId) managerIds.add(matchup.away.managerId);
    }
    for (const managerId of managerIds) {
      const stats = computeManagerSeasonStats(seasonMatchups, managerId, {
        winnersBracket: bracket,
      });
      const matched = kind === "championship" ? stats.championship : stats.runnerUp;
      if (matched) {
        const labels = labelFor(managerId);
        return {
          season: seasonMatchups[0]?.season ?? null,
          leagueSeasonId,
          managerId,
          displayName: labels.displayName,
          username: labels.username,
        };
      }
    }
  }
  return null;
}
