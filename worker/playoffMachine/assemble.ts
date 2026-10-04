import type {
  PlayoffMachineGame,
  PlayoffMachineLeagueRef,
  PlayoffMachineResponse,
  PlayoffMachineTeam,
} from "../../shared/api/playoffMachine";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import { detectPlayoffImplicationsSupport } from "../analytics/playoffImplications";
import { weekRange } from "../history/bounds";
import { DEFAULT_WEEK_CONCURRENCY } from "../history/groups";
import { openScoringWeek } from "../history/weekBounds";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize/matchup";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeagueUser, SleeperRoster } from "../sleeper/schemas/league";
import { loadToolBoards } from "../tools/context";

const FUTURE_WEEK_CACHE_SECONDS = 21600;
const EMPTY_MESSAGE = "Regular season is over for this league.";
const DIVISION_MESSAGE = "Division leagues aren't supported yet.";

function emptyResponse(): PlayoffMachineResponse {
  return {
    leagues: [],
    leagueId: null,
    status: "empty",
    message: null,
    median: false,
    playoffTeams: null,
    weeks: [],
    teams: [],
    games: [],
  };
}

function shell(
  leagues: PlayoffMachineLeagueRef[],
  leagueId: string,
  status: PlayoffMachineResponse["status"],
  message: string | null,
  median: boolean,
  playoffTeams: number | null,
): PlayoffMachineResponse {
  return {
    leagues,
    leagueId,
    status,
    message,
    median,
    playoffTeams,
    weeks: [],
    teams: [],
    games: [],
  };
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function recordPoints(
  settings: Record<string, unknown> | null | undefined,
  whole: string,
  decimal: string,
): number {
  return (asNumber(settings?.[whole]) ?? 0) + (asNumber(settings?.[decimal]) ?? 0) / 100;
}

function teamIdentity(roster: SleeperRoster, users: readonly SleeperLeagueUser[]) {
  const user = users.find((row) => row.user_id === roster.owner_id);
  const displayName = user?.display_name?.trim() || null;
  const username = user?.username?.trim() || null;
  const fromMeta = user?.metadata?.team_name;
  const team = typeof fromMeta === "string" ? fromMeta.trim() : "";
  return {
    name: team || displayName || username || "—",
    avatarUrl: sleeperAvatarUrl(user?.avatar),
    displayName,
    username,
  };
}

function toTeam(
  roster: SleeperRoster,
  users: readonly SleeperLeagueUser[],
): PlayoffMachineTeam {
  const settings = roster.settings ?? {};
  return {
    rosterId: roster.roster_id,
    ...teamIdentity(roster, users),
    wins: Math.trunc(asNumber(settings.wins) ?? 0),
    losses: Math.trunc(asNumber(settings.losses) ?? 0),
    ties: Math.trunc(asNumber(settings.ties) ?? 0),
    pointsFor: recordPoints(settings, "fpts", "fpts_decimal"),
    pointsAgainst: recordPoints(settings, "fpts_against", "fpts_against_decimal"),
  };
}

export async function assemblePlayoffMachine(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
  focusLeagueId: string | null = null,
): Promise<PlayoffMachineResponse> {
  const state = await client.getNflState();
  const season = state.league_season || state.season || null;
  if (!season) return emptyResponse();

  const scanWeek = state.display_week || state.week || 1;
  const loaded = await loadToolBoards(client, userId, scanWeek, season, now, null);
  const leagues: PlayoffMachineLeagueRef[] = loaded.boards.map((board) => ({
    leagueId: board.league.league_id,
    name: (board.league.name || board.league.league_id).trim(),
    avatarUrl: sleeperAvatarUrl(board.league.avatar),
  }));
  const board =
    loaded.boards.find((row) => row.league.league_id === focusLeagueId) ??
    loaded.boards[0];
  if (!board) return emptyResponse();

  const leagueId = board.league.league_id;
  const support = detectPlayoffImplicationsSupport(board.league.settings ?? null);
  const median = support.leagueAverageMatch;
  const playoffTeams = support.playoffSlots;

  if (support.divisions != null && support.divisions > 0) {
    return shell(
      leagues,
      leagueId,
      "unsupported",
      DIVISION_MESSAGE,
      median,
      playoffTeams,
    );
  }
  if (!support.supported && !median) {
    return shell(leagues, leagueId, "unsupported", support.reason, median, playoffTeams);
  }

  const openWeek = openScoringWeek({ isCurrentSeason: true, nflState: state });
  const playoffWeekStart = support.playoffWeekStart;
  if (openWeek == null || playoffWeekStart == null || openWeek >= playoffWeekStart) {
    return shell(leagues, leagueId, "empty", EMPTY_MESSAGE, median, playoffTeams);
  }

  const weeks = weekRange(openWeek, playoffWeekStart - 1);
  if (weeks.length === 0) {
    return shell(leagues, leagueId, "empty", EMPTY_MESSAGE, median, playoffTeams);
  }

  const ownersByRoster = new Map<number, string | null>();
  for (const roster of board.rosters) {
    ownersByRoster.set(roster.roster_id, roster.owner_id ?? null);
  }

  const [users, weekEntries] = await Promise.all([
    client.getLeagueUsers(leagueId),
    client.mapWithConcurrency(weeks, DEFAULT_WEEK_CONCURRENCY, async (week) => {
      const options =
        week === openWeek ? undefined : { cacheTtlSeconds: FUTURE_WEEK_CACHE_SECONDS };
      const dtos = await client.getLeagueMatchups(leagueId, week, options);
      return normalizeMatchupEntries(dtos, {
        leagueSeasonId: leagueId,
        season: board.league.season,
        week,
        ownersByRoster,
      });
    }),
  ]);

  const games: PlayoffMachineGame[] = [];
  for (const entries of weekEntries) {
    for (const matchup of pairNormalizedMatchups(entries, {
      settings: board.league.settings ?? null,
    })) {
      if (matchup.kind !== "two_team" && matchup.kind !== "incomplete") continue;
      const home = matchup.home?.rosterSlotId;
      const away = matchup.away?.rosterSlotId;
      if (home == null || away == null || home < 0 || away < 0) continue;
      games.push({ week: matchup.week, homeRosterId: home, awayRosterId: away });
    }
  }

  return {
    leagues,
    leagueId,
    status: "ready",
    message: null,
    median,
    playoffTeams,
    weeks,
    teams: board.rosters.map((roster) => toTeam(roster, users)),
    games,
  };
}
