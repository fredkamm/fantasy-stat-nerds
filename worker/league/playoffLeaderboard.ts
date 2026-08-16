import type { PlayoffLeaderboardRow } from "../../shared/api/seasons";
import { includeInMemberDirectory } from "../../shared/domain/membership";
import { winningPercentage } from "../../shared/domain/stats";
import { computeLeagueManagerSheets } from "../analytics";
import type { LeagueAnalyticsContext } from "./assembleContext";
import { type LabelFn, seasonManagerRef } from "./managerLabels";
import { leagueSheetInputFrom } from "./sheetInput";

/** Minimum countable playoff-stage games for sample disclosure. */
export const PLAYOFF_SAMPLE_MINIMUM = 3;

function emptyPlayoffRow(
  managerId: string,
  labelFor: LabelFn,
): PlayoffLeaderboardRow {
  return {
    manager: seasonManagerRef(managerId, labelFor, { teamName: null }),
    playoffAppearances: 0,
    playoffAppearancePercentage: null,
    playoffGames: 0,
    playoffWins: 0,
    playoffLosses: 0,
    playoffTies: 0,
    playoffWinningPercentage: null,
    championships: 0,
    runnerUpFinishes: 0,
    sampleMet: false,
  };
}

export function buildPlayoffLeaderboard(
  ctx: LeagueAnalyticsContext,
  labelFor: LabelFn,
): PlayoffLeaderboardRow[] {
  const sheets = computeLeagueManagerSheets(leagueSheetInputFrom(ctx));
  const rows: PlayoffLeaderboardRow[] = [];

  for (const manager of ctx.membership?.managers ?? []) {
    if (
      !includeInMemberDirectory({
        membershipStatus: manager.membershipStatus,
        primarySeasons: manager.primarySeasons,
      })
    ) {
      continue;
    }

    const isCurrent = manager.membershipStatus === "current";
    const sheet = sheets.get(manager.managerId);
    if (!sheet) {
      if (isCurrent) rows.push(emptyPlayoffRow(manager.managerId, labelFor));
      continue;
    }

    const playoffGames = sheet.playoff.wins + sheet.playoff.losses + sheet.playoff.ties;
    const hasPlayoffStats =
      playoffGames > 0 || sheet.championships > 0 || sheet.runnerUpFinishes > 0;
    if (!hasPlayoffStats && !isCurrent) continue;

    rows.push({
      manager: seasonManagerRef(manager.managerId, labelFor, {
        teamName: null,
      }),
      playoffAppearances: sheet.playoffAppearances,
      playoffAppearancePercentage:
        sheet.seasonsParticipated > 0
          ? sheet.playoffAppearances / sheet.seasonsParticipated
          : null,
      playoffGames,
      playoffWins: sheet.playoff.wins,
      playoffLosses: sheet.playoff.losses,
      playoffTies: sheet.playoff.ties,
      playoffWinningPercentage: winningPercentage(sheet.playoff),
      championships: sheet.championships,
      runnerUpFinishes: sheet.runnerUpFinishes,
      sampleMet: playoffGames >= PLAYOFF_SAMPLE_MINIMUM,
    });
  }

  rows.sort(
    (a, b) =>
      b.championships - a.championships ||
      b.playoffWins - a.playoffWins ||
      (b.playoffAppearancePercentage ?? -1) - (a.playoffAppearancePercentage ?? -1) ||
      b.playoffAppearances - a.playoffAppearances ||
      (b.playoffWinningPercentage ?? -1) - (a.playoffWinningPercentage ?? -1) ||
      b.playoffGames - a.playoffGames,
  );
  return rows;
}
