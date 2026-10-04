import {
  GAMEDAY_PAGE_SIZE,
  type GamedayLeagueRef,
  type GamedayResponse,
} from "../../shared/api/gameday";
import { compareLeagueOrder } from "../discovery/service";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import type { NflState, SleeperLeague } from "../sleeper/schemas/league";
import { buildReport } from "./report";
import {
  buildGamedaySchedule,
  easternDate,
  slateWindow,
  teamsPlayingOn,
} from "./schedule";

const LEAGUE_CONCURRENCY = 5;
/** Shared origin-cache window for scores, stats, and matchups while games are live. */
const LIVE_CACHE_TTL_SECONDS = 30;

export type GamedayQuery = {
  leagueIds: string[] | null;
  fresh: boolean;
};

function scoringWeek(state: NflState): number | null {
  const week = state.leg || state.week || state.display_week;
  return week ? week : null;
}

function isBestBall(league: SleeperLeague): boolean {
  return Boolean(league.settings?.best_ball);
}

export function parseGamedayLeagueIds(raw: string | null): string[] | null {
  if (raw == null) return null;
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (!/^[0-9]+$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length === GAMEDAY_PAGE_SIZE) break;
  }
  return ids;
}

function emptyResponse(now: number, fresh: boolean): GamedayResponse {
  return {
    week: null,
    date: easternDate(now),
    checkedAt: now,
    firstKickoff: null,
    slateFinal: true,
    leagues: [],
    reports: [],
    fresh,
  };
}

export async function assembleGameday(
  client: SleeperClient,
  userId: string,
  now: number,
  query: GamedayQuery,
): Promise<GamedayResponse> {
  const state = await client.getNflState();
  const week = scoringWeek(state);
  const season = state.league_season || state.season || null;
  if (!week || !season) return emptyResponse(now, query.fresh);

  const date = easternDate(now);
  const leagues = await client.getUserLeagues(userId, season);
  const active = leagues
    .filter((league) => !isBestBall(league))
    .map((league) => ({
      league,
      displayOrder: league.display_order ?? null,
      name: league.name ?? null,
    }))
    .sort(compareLeagueOrder)
    .map(({ league }) => league);

  const catalog: GamedayLeagueRef[] = active.map((league) => ({
    leagueId: league.league_id,
    name: (league.name || league.league_id).trim(),
  }));

  const byId = new Map(active.map((league) => [league.league_id, league]));
  const shown = (
    query.leagueIds
      ? query.leagueIds.flatMap((id) => {
          const league = byId.get(id);
          return league ? [league] : [];
        })
      : active.slice(0, GAMEDAY_PAGE_SIZE)
  ).slice(0, GAMEDAY_PAGE_SIZE);

  const live = query.fresh ? { cacheTtlSeconds: LIVE_CACHE_TTL_SECONDS } : undefined;
  const [players, scores, weekStats, projections] = await Promise.all([
    getCachedPlayerCatalog(client, { now }),
    client.getWeekScores(season, week, live),
    client.getWeekStats(season, week, live),
    query.fresh
      ? Promise.resolve(null)
      : client.getWeekProjections(season, week).catch(() => null),
  ]);

  const schedule = buildGamedaySchedule(scores);
  const playingTeams = teamsPlayingOn(schedule, date);
  const { firstKickoff, slateFinal } = slateWindow(schedule, date);

  const reports = await client.mapWithConcurrency(
    shown,
    LEAGUE_CONCURRENCY,
    async (league) => {
      const [rosters, matchups, users] = await Promise.all([
        client.getLeagueRosters(league.league_id),
        client.getLeagueMatchups(league.league_id, week, live),
        query.fresh ? Promise.resolve([]) : client.getLeagueUsers(league.league_id),
      ]);
      return buildReport(
        league,
        userId,
        rosters,
        matchups,
        users,
        players,
        playingTeams,
        projections,
        weekStats,
        schedule,
        now,
      );
    },
  );

  return {
    week,
    date,
    checkedAt: now,
    firstKickoff,
    slateFinal,
    leagues: catalog,
    reports,
    fresh: query.fresh,
  };
}
