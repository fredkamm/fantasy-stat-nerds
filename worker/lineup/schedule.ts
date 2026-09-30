import type { SleeperWeekScore } from "../sleeper/schemas/week";

export type TeamGame = {
  opponent: string;
  home: boolean;
  kickoff: number | null;
  locked: boolean;
};

export function kickoffMs(
  startTime: number | null | undefined,
  dateTime: string | null | undefined,
): number | null {
  if (typeof startTime === "number" && Number.isFinite(startTime) && startTime > 0) {
    return startTime < 1_000_000_000_000
      ? Math.round(startTime * 1000)
      : Math.round(startTime);
  }
  if (!dateTime) return null;
  const parsed = Date.parse(dateTime.replace("Z", "+00:00"));
  return Number.isFinite(parsed) ? parsed : null;
}

export function buildTeamSchedule(
  scores: readonly SleeperWeekScore[],
  now: number,
): Map<string, TeamGame> {
  const schedule = new Map<string, TeamGame>();
  for (const game of scores) {
    const meta = game.metadata;
    if (!meta || meta.canceled) continue;
    const home = meta.home_team?.toUpperCase();
    const away = meta.away_team?.toUpperCase();
    const kickoff = kickoffMs(game.start_time, meta.date_time);
    const locked =
      meta.is_over === true ||
      meta.is_in_progress === true ||
      meta.has_started === true ||
      (kickoff != null && now >= kickoff);
    const shared = { kickoff, locked };
    if (home && away) {
      schedule.set(home, { ...shared, opponent: away, home: true });
      schedule.set(away, { ...shared, opponent: home, home: false });
    }
  }
  return schedule;
}

export function gameForTeam(
  schedule: ReadonlyMap<string, TeamGame>,
  team: string | null | undefined,
): TeamGame | null {
  if (!team) return null;
  return schedule.get(team.toUpperCase()) ?? null;
}
