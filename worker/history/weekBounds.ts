import type { LeagueSeason } from "../../shared/domain/league";
import type { NflState } from "../sleeper/schemas/league";
import {
  FALLBACK_MAX_REGULAR_WEEK,
  MAX_TRANSACTION_ROUNDS,
  readSettingsNumber,
  weekRange,
} from "./bounds";

function playoffWeekSpan(playoffTeams: number): number {
  return Math.max(2, Math.ceil(Math.log2(Math.max(playoffTeams, 2))));
}

export function nflRegularSeasonUnderway(nflState: NflState | null): boolean {
  const type = nflState?.season_type;
  return type === "regular" || type === "post";
}

/**
 * League week that still has live NFL games. Sleeper keeps `week` on that leg
 * until the week is official, so matchups in it must not become W/L yet.
 * Null for past seasons and the offseason.
 */
export function openScoringWeek(input: {
  isCurrentSeason: boolean;
  nflState: NflState | null;
}): number | null {
  if (!input.isCurrentSeason || !nflRegularSeasonUnderway(input.nflState)) return null;
  const week = input.nflState?.week;
  if (week == null || !Number.isFinite(week)) return null;
  return Math.trunc(week);
}

/**
 * Resolve matchup weeks for a season, including playoff weeks when known.
 * Prefer settings.start_week + playoff_week_start; clamp current seasons to NFL week.
 */
export function resolveMatchupWeeks(input: {
  league: LeagueSeason;
  nflState: NflState | null;
  isCurrentSeason: boolean;
}): number[] {
  const startWeek = readSettingsNumber(input.league.settings, "start_week") ?? 1;
  const playoffStart = readSettingsNumber(input.league.settings, "playoff_week_start");
  const playoffTeams = readSettingsNumber(input.league.settings, "playoff_teams") ?? 6;

  let endWeek: number;
  if (playoffStart != null && playoffStart >= startWeek) {
    // Include championship / consolation weeks after playoff start.
    endWeek = playoffStart + playoffWeekSpan(playoffTeams) - 1;
  } else {
    endWeek = FALLBACK_MAX_REGULAR_WEEK;
  }

  if (input.isCurrentSeason) {
    if (!nflRegularSeasonUnderway(input.nflState)) return [];
    if (input.nflState?.week != null) {
      const nflWeek = Math.trunc(input.nflState.week);
      if (nflWeek >= startWeek) {
        endWeek = Math.min(endWeek, nflWeek);
      } else {
        return [];
      }
    }
  }

  return weekRange(startWeek, endWeek);
}

/**
 * Future regular-season weeks after the NFL week clamp (exclusive of playoff start).
 * Used for playoff-implication schedule recovery — not for historical score walks.
 */
export function resolveRemainingRegularWeeks(input: {
  league: LeagueSeason;
  nflState: NflState | null;
  isCurrentSeason: boolean;
}): number[] {
  if (!input.isCurrentSeason || !nflRegularSeasonUnderway(input.nflState)) return [];
  if (input.nflState?.week == null) return [];

  const startWeek = readSettingsNumber(input.league.settings, "start_week") ?? 1;
  const playoffStart = readSettingsNumber(input.league.settings, "playoff_week_start");
  if (playoffStart == null || playoffStart <= startWeek) return [];

  const nflWeek = Math.trunc(input.nflState.week);
  // Weeks strictly after the loaded clamp through the last regular-season week.
  const from = Math.max(startWeek, nflWeek + 1);
  const to = playoffStart - 1;
  return weekRange(from, to);
}

/**
 * Transaction rounds track Sleeper legs/weeks. Bound to a defensible window.
 */
export function resolveTransactionRounds(input: {
  league: LeagueSeason;
  nflState: NflState | null;
  isCurrentSeason: boolean;
}): number[] {
  const startWeek = readSettingsNumber(input.league.settings, "start_week") ?? 1;
  const playoffStart = readSettingsNumber(input.league.settings, "playoff_week_start");
  const playoffTeams = readSettingsNumber(input.league.settings, "playoff_teams") ?? 6;

  let endWeek =
    playoffStart != null
      ? playoffStart + playoffWeekSpan(playoffTeams) - 1
      : FALLBACK_MAX_REGULAR_WEEK + 4;

  if (input.isCurrentSeason && input.nflState?.leg != null) {
    endWeek = Math.min(endWeek, Math.trunc(input.nflState.leg));
  } else if (input.isCurrentSeason && input.nflState?.week != null) {
    endWeek = Math.min(endWeek, Math.trunc(input.nflState.week));
  }

  endWeek = Math.min(endWeek, startWeek + MAX_TRANSACTION_ROUNDS - 1);
  return weekRange(startWeek, endWeek);
}
