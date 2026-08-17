import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { buildManagerAwards } from "../../shared/domain/managerAwards";
import type { ManagerCareerStats, RecordLine } from "../../shared/domain/stats";
import { computeManagerCareerStats } from "./manager";
import { computeMedianWins } from "./median";
import {
  computeManagerSeasonStats,
  countMissedPlayoffs,
  type PlayoffTenureSnapshot,
} from "./season";
import { managerHasCountableGames } from "./sides";

export type LeagueSheetSeason = {
  leagueSeasonId: string;
  season?: string | null;
  status?: string | null;
  isCurrentSeason?: boolean;
};

export type LeagueSheetManager = {
  managerId: ManagerId;
  snapshots: PlayoffTenureSnapshot[];
};

export type LeagueSheetInput = {
  matchups: NormalizedMatchup[];
  leagueSeasons: LeagueSheetSeason[];
  winnersBracketBySeason: ReadonlyMap<string, PlayoffBracketMatch[]>;
  leagueAverageMatchBySeason: ReadonlyMap<string, boolean>;
  managers: LeagueSheetManager[];
};

/** Canonical per-manager numbers. Every league page should read this sheet. */
export type ManagerStatSheet = {
  managerId: ManagerId;
  career: ManagerCareerStats;
  /** Regular-season head-to-head vs other managers. */
  h2h: RecordLine;
  playoff: RecordLine;
  median: RecordLine | null;
  medianSeasons: number;
  missedPlayoffs: number;
  championships: number;
  runnerUpFinishes: number;
  championshipSeasons: string[];
  runnerUpSeasons: string[];
  /** Completed-season regular-season points-for leaders (ties share the award). */
  scoringTitles: number;
  scoringTitleSeasons: string[];
  seasonsParticipated: number;
  playoffAppearances: number;
};

export function leagueMedianEnabled(
  flags: ReadonlyMap<string, boolean>,
): boolean {
  return [...flags.values()].some(Boolean);
}

export function computeLeagueManagerSheets(
  input: LeagueSheetInput,
): Map<string, ManagerStatSheet> {
  const medianOn = leagueMedianEnabled(input.leagueAverageMatchBySeason);
  const median = medianOn
    ? computeMedianWins(input.matchups, input.leagueAverageMatchBySeason)
    : null;

  const pointsBySeason = new Map<string, Map<string, number>>();
  const sheets = new Map<string, ManagerStatSheet>();
  for (const manager of input.managers) {
    sheets.set(
      manager.managerId,
      buildSheet(input, manager, median, medianOn, pointsBySeason),
    );
  }
  applyScoringTitles(sheets, input.leagueSeasons, pointsBySeason);
  return sheets;
}

export function awardsFromSheet(sheet: ManagerStatSheet | undefined) {
  if (!sheet) return [];
  return buildManagerAwards({
    championships: sheet.championships,
    championshipSeasons: sheet.championshipSeasons,
    runnerUpFinishes: sheet.runnerUpFinishes,
    runnerUpSeasons: sheet.runnerUpSeasons,
    scoringTitles: sheet.scoringTitles,
    scoringTitleSeasons: sheet.scoringTitleSeasons,
  });
}

function buildSheet(
  input: LeagueSheetInput,
  manager: LeagueSheetManager,
  median: ReturnType<typeof computeMedianWins> | null,
  medianOn: boolean,
  pointsBySeason: Map<string, Map<string, number>>,
): ManagerStatSheet {
  const career = computeManagerCareerStats(input.matchups, manager.managerId);
  let seasonsParticipated = 0;
  let playoffAppearances = 0;
  let championships = 0;
  let runnerUpFinishes = 0;
  const championshipSeasons: string[] = [];
  const runnerUpSeasons: string[] = [];

  for (const season of input.leagueSeasons) {
    const seasonMatchups = input.matchups.filter(
      (matchup) => matchup.leagueSeasonId === season.leagueSeasonId,
    );
    const snapshot = manager.snapshots.find(
      (row) => row.leagueSeasonId === season.leagueSeasonId,
    );
    const participated = managerHasCountableGames(seasonMatchups, manager.managerId);
    if (!participated && snapshot?.role !== "primary") continue;
    seasonsParticipated += 1;

    const stats = computeManagerSeasonStats(seasonMatchups, manager.managerId, {
      winnersBracket: input.winnersBracketBySeason.get(season.leagueSeasonId),
      rosterSlotId: snapshot?.rosterSlotId,
      role: snapshot?.role,
    });
    if (participated) {
      addSeasonPoints(pointsBySeason, season.leagueSeasonId, manager.managerId, stats.pointsFor);
    }
    if (stats.playoffAppearance) playoffAppearances += 1;
    if (stats.championship) {
      championships += 1;
      if (season.season) championshipSeasons.push(season.season);
    }
    if (stats.runnerUp) {
      runnerUpFinishes += 1;
      if (season.season) runnerUpSeasons.push(season.season);
    }
  }

  return {
    managerId: manager.managerId,
    career,
    h2h: career.regularSeason,
    playoff: career.playoff,
    median: medianOn
      ? {
          wins: median?.wins[manager.managerId] ?? 0,
          losses: median?.losses[manager.managerId] ?? 0,
          ties: median?.ties[manager.managerId] ?? 0,
        }
      : null,
    medianSeasons: median?.seasons[manager.managerId] ?? 0,
    missedPlayoffs: countMissedPlayoffs({
      managerId: manager.managerId,
      seasons: input.leagueSeasons,
      snapshots: manager.snapshots,
      matchups: input.matchups,
      winnersBracketBySeason: input.winnersBracketBySeason,
    }),
    championships,
    runnerUpFinishes,
    championshipSeasons,
    runnerUpSeasons,
    scoringTitles: 0,
    scoringTitleSeasons: [],
    seasonsParticipated,
    playoffAppearances,
  };
}

function addSeasonPoints(
  pointsBySeason: Map<string, Map<string, number>>,
  leagueSeasonId: string,
  managerId: string,
  pointsFor: number,
): void {
  const seasonPoints = pointsBySeason.get(leagueSeasonId) ?? new Map<string, number>();
  seasonPoints.set(managerId, pointsFor);
  pointsBySeason.set(leagueSeasonId, seasonPoints);
}

/** Current NFL season still in progress does not award a scoring title. */
function seasonIsInProgress(season: LeagueSheetSeason): boolean {
  return Boolean(season.isCurrentSeason) && season.status !== "complete";
}

function applyScoringTitles(
  sheets: Map<string, ManagerStatSheet>,
  seasons: LeagueSheetSeason[],
  pointsBySeason: Map<string, Map<string, number>>,
): void {
  for (const season of seasons) {
    if (seasonIsInProgress(season)) continue;
    const pf = pointsBySeason.get(season.leagueSeasonId);
    if (!pf || pf.size === 0) continue;
    let max = 0;
    for (const value of pf.values()) {
      if (value > max) max = value;
    }
    if (!(max > 0)) continue;
    const year = season.season ?? null;
    for (const [managerId, value] of pf) {
      if (value !== max) continue;
      const sheet = sheets.get(managerId);
      if (!sheet) continue;
      sheet.scoringTitles += 1;
      if (year) sheet.scoringTitleSeasons.push(year);
    }
  }
}
