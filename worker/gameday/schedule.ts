import type { SleeperWeekScore } from "../sleeper/schemas/week";

const EASTERN = "America/New_York";

export type TeamInfo = {
  isOver: boolean;
  isInProgress: boolean;
  hasStarted: boolean;
  day: string | null;
  opponent: string;
  home: boolean;
  kickoff: number | null;
};

/** Calendar date in America/New_York, YYYY-MM-DD. */
export function easternDate(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: EASTERN,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

function kickoffMs(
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

function metaDay(meta: object): string | null {
  if (!("day" in meta)) return null;
  const day = meta.day;
  return typeof day === "string" && day ? day.slice(0, 10) : null;
}

/** Port of team_schedule. Kickoff is epoch ms; the slate day is Eastern, not UTC. */
export function buildGamedaySchedule(
  scores: readonly SleeperWeekScore[],
): Map<string, TeamInfo> {
  const schedule = new Map<string, TeamInfo>();
  for (const game of scores) {
    const meta = game.metadata;
    if (!meta || meta.canceled) continue;
    const home = meta.home_team?.toUpperCase();
    const away = meta.away_team?.toUpperCase();
    const kickoff = kickoffMs(game.start_time, meta.date_time);
    const info = {
      isOver: meta.is_over === true,
      isInProgress: meta.is_in_progress === true,
      hasStarted:
        meta.has_started === true ||
        meta.is_in_progress === true ||
        meta.is_over === true,
      day: metaDay(meta),
      kickoff,
    };
    if (home) {
      schedule.set(home, {
        ...info,
        opponent: away ?? "?",
        home: true,
      });
    }
    if (away) {
      schedule.set(away, {
        ...info,
        opponent: home ?? "?",
        home: false,
      });
    }
  }
  return schedule;
}

/** Eastern date of the kickoff. Falls back to Sleeper's day string. */
export function slateDay(info: TeamInfo): string | null {
  if (info.kickoff != null) return easternDate(info.kickoff);
  return info.day;
}

export function scheduleInfo(
  schedule: ReadonlyMap<string, TeamInfo>,
  team: string | null | undefined,
): TeamInfo | null {
  if (!team) return null;
  return schedule.get(team.toUpperCase()) ?? null;
}

export function gameHasStarted(
  team: string | null | undefined,
  schedule: ReadonlyMap<string, TeamInfo>,
  now: number,
  missing = false,
): boolean {
  const info = scheduleInfo(schedule, team);
  if (!info) return missing;
  if (info.isOver || info.isInProgress || info.hasStarted) return true;
  return info.kickoff != null && now >= info.kickoff;
}

export function gameIsLive(
  team: string | null | undefined,
  schedule: ReadonlyMap<string, TeamInfo>,
): boolean {
  const info = scheduleInfo(schedule, team);
  if (!info || info.isOver) return false;
  return info.isInProgress || info.hasStarted;
}

export function teamsPlayingOn(
  schedule: ReadonlyMap<string, TeamInfo>,
  target: string,
  includeFinal = false,
): Set<string> {
  const teams = new Set<string>();
  for (const [team, info] of schedule) {
    if (slateDay(info) !== target) continue;
    if (!includeFinal && info.isOver) continue;
    teams.add(team);
  }
  return teams;
}

export function slateWindow(
  schedule: ReadonlyMap<string, TeamInfo>,
  today: string,
): { firstKickoff: number | null; slateFinal: boolean } {
  let firstKickoff: number | null = null;
  let any = false;
  let allFinal = true;
  for (const info of schedule.values()) {
    if (slateDay(info) !== today) continue;
    any = true;
    if (!info.isOver) allFinal = false;
    if (info.kickoff != null && (firstKickoff == null || info.kickoff < firstKickoff)) {
      firstKickoff = info.kickoff;
    }
  }
  return { firstKickoff, slateFinal: !any || allFinal };
}

export function opponentLabel(info: TeamInfo | null): string {
  if (!info) return "";
  const opp = info.opponent || "?";
  return info.home ? `vs ${opp}` : `@ ${opp}`;
}
