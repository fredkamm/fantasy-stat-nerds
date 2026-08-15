import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import type { ManagerCareerStats, RecordLine } from "../../shared/domain/stats";
import { computeManagerCareerStats } from "./manager";
import { computeMedianWins } from "./median";
import {
  computeManagerSeasonStats,
  countMissedPlayoffs,
  type PlayoffTenureSnapshot,
} from "./season";

export type LeagueSheetSeason = {
  leagueSeasonId: string;
  season?: string | null;
  status?: string | null;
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
  consolation: RecordLine;
  median: RecordLine | null;
  medianSeasons: number;
  missedPlayoffs: number;
  championships: number;
  runnerUpFinishes: number;
  championshipSeasons: string[];
  runnerUpSeasons: string[];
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

  const sheets = new Map<string, ManagerStatSheet>();
  for (const manager of input.managers) {
    sheets.set(
      manager.managerId,
      buildSheet(input, manager, median, medianOn),
    );
  }
  return sheets;
}

function buildSheet(
  input: LeagueSheetInput,
  manager: LeagueSheetManager,
  median: ReturnType<typeof computeMedianWins> | null,
  medianOn: boolean,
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
    const participated = seasonMatchups.some(
      (matchup) =>
        matchup.home?.managerId === manager.managerId ||
        matchup.away?.managerId === manager.managerId,
    );
    if (!participated && !snapshot) continue;
    seasonsParticipated += 1;

    const stats = computeManagerSeasonStats(seasonMatchups, manager.managerId, {
      winnersBracket: input.winnersBracketBySeason.get(season.leagueSeasonId),
      rosterSlotId: snapshot?.rosterSlotId,
    });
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
    consolation: career.consolation,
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
    seasonsParticipated,
    playoffAppearances,
  };
}
