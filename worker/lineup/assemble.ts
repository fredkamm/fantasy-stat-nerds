import type { LineupResponse } from "../../shared/api/lineup";
import type { SleeperClient } from "../sleeper/client";
import { loadToolBoards, readNflWeek } from "../tools/context";
import { checkLeague } from "./rules";
import { buildTeamSchedule } from "./schedule";
import { USAGE_LOOKBACK_WEEKS, usageShares, type PriorWeek } from "./signals";

const ROSTER_CONCURRENCY = 4;

async function loadPriorWeeks(
  client: SleeperClient,
  season: string,
  week: number,
  now: number,
): Promise<PriorWeek[]> {
  const completed: number[] = [];
  for (let prior = 1; prior < week; prior += 1) completed.push(prior);
  if (completed.length === 0) return [];
  const loaded = await client.mapWithConcurrency(
    completed,
    ROSTER_CONCURRENCY,
    async (prior): Promise<PriorWeek | null> => {
      try {
        const [stats, scores] = await Promise.all([
          client.getWeekStats(season, prior),
          client.getWeekScores(season, prior, { cacheTtlSeconds: 86_400 }),
        ]);
        return {
          week: prior,
          stats,
          schedule: buildTeamSchedule(scores, now),
        };
      } catch {
        return null;
      }
    },
  );
  return loaded.filter((row): row is PriorWeek => row != null);
}

export async function assembleLineup(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
  focusLeagueId: string | null = null,
): Promise<LineupResponse> {
  const nfl = await readNflWeek(client);
  if (!nfl) {
    return { week: null, checkedAt: now, projectionsAvailable: true, leagues: [] };
  }

  const [loaded, scores, projections] = await Promise.all([
    loadToolBoards(client, userId, nfl.week, nfl.season, now, focusLeagueId),
    client.getWeekScores(nfl.season, nfl.week),
    client.getWeekProjections(nfl.season, nfl.week).catch(() => null),
  ]);

  const projectionsAvailable = projections != null && Object.keys(projections).length > 0;
  const schedule = buildTeamSchedule(scores, now);
  const priorWeeks = projectionsAvailable
    ? await loadPriorWeeks(client, nfl.season, nfl.week, now)
    : [];
  const lookback = priorWeeks
    .filter((row) => row.week >= nfl.week - USAGE_LOOKBACK_WEEKS)
    .map((row) => row.stats);
  const shares = usageShares(loaded.catalog, lookback);

  const leagues = loaded.boards.map((board) =>
    checkLeague({
      leagueId: board.league.league_id,
      name: (board.league.name ?? board.league.league_id).trim(),
      rosterPositions: board.league.roster_positions,
      scoring: board.league.scoring_settings ?? null,
      starters: board.starters,
      players: board.players,
      reserve: board.reserve,
      taxi: board.taxi,
      rosterFound: board.rosterFound,
      catalog: loaded.catalog,
      projections: projectionsAvailable ? projections : null,
      projectionsAvailable,
      schedule,
      priorWeeks,
      usageShares: shares,
    }),
  );

  return {
    week: nfl.week,
    checkedAt: now,
    projectionsAvailable,
    leagues,
  };
}
