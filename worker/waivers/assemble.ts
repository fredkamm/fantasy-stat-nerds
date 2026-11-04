import type { WaiversResponse } from "../../shared/api/waivers";
import type { SleeperClient } from "../sleeper/client";
import { buildTeamSchedule } from "../lineup/schedule";
import { loadToolBoards, readNflWeek } from "../tools/context";
import { loadFaabHistory, type FetchBudget } from "./history";
import { isDynastyLeague } from "./leagueFacts";
import { loadDailyRanks, EMPTY_RANKS } from "./ranks";
import { evaluateLeague, seasonHasPpg } from "./score";

const PAST_LOOKBACK = 3;

function planningWeek(week: number, now: number): number {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
  }).format(new Date(now));
  return weekday === "Tue" ? week + 1 : week;
}

function countMap(
  rows: Array<{ player_id?: string | null; count?: number | null }>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!row.player_id) continue;
    counts.set(row.player_id, row.count ?? 0);
  }
  return counts;
}

function ownedMap(raw: Record<string, unknown>): Map<string, number> {
  const owned = new Map<string, number>();
  for (const [playerId, row] of Object.entries(raw)) {
    if (!row || typeof row !== "object" || !("owned" in row)) continue;
    const value = row.owned;
    if (typeof value === "number" && Number.isFinite(value)) owned.set(playerId, value);
  }
  return owned;
}

export async function assembleWaivers(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
  focusLeagueId: string | null = null,
): Promise<WaiversResponse> {
  const nfl = await readNflWeek(client);
  if (!nfl) return { week: null, checkedAt: now, leagues: [] };

  const week = planningWeek(nfl.week, now);
  const loaded = await loadToolBoards(
    client,
    userId,
    week,
    nfl.season,
    now,
    focusLeagueId,
  );
  const budget: FetchBudget = { spent: false };
  const state = await client.getNflState();
  const seasonType = (state.season_type ?? "regular").toLowerCase();
  const needOwned = loaded.boards.some(
    (board) => !isDynastyLeague(board.league.settings),
  );

  const recentWeeks: number[] = [];
  const last = week - 1;
  if (last >= 1) {
    const first = Math.max(1, last - PAST_LOOKBACK + 1);
    for (let prior = first; prior <= last; prior += 1) recentWeeks.push(prior);
  }

  const [
    projections,
    trending24,
    trending72,
    trendingIconRows,
    seasonStats,
    ownedRaw,
    recentRows,
    ranks,
    scores,
  ] = await Promise.all([
    client.getWeekProjections(nfl.season, week).catch(() => ({})),
    client.getTrendingAdds(24, 100).catch(() => []),
    client.getTrendingAdds(72, 100).catch(() => []),
    client.getTrendingAdds(24, 25).catch(() => []),
    client.getSeasonStats(nfl.season).catch(() => ({})),
    needOwned
      ? client.getResearch(seasonType, nfl.season, week).catch(() => ({}))
      : Promise.resolve({}),
    client.mapWithConcurrency(recentWeeks, 3, async (prior) => {
      try {
        return { week: prior, stats: await client.getWeekStats(nfl.season, prior) };
      } catch {
        return null;
      }
    }),
    loadDailyRanks(client, loaded.catalog, nfl.season, week, budget, now).catch(
      () => EMPTY_RANKS,
    ),
    client.getWeekScores(nfl.season, week).catch(() => []),
  ]);

  const recentStats = new Map<number, Record<string, Record<string, unknown>>>();
  for (const row of recentRows) {
    if (row) recentStats.set(row.week, row.stats);
  }
  const usePpg = seasonHasPpg(seasonStats);
  const owned = ownedMap(ownedRaw);
  const iconIds = new Set(
    trendingIconRows
      .map((row) => row.player_id)
      .filter((id): id is string => Boolean(id)),
  );

  const leagues = [];
  for (const board of loaded.boards) {
    const history = await loadFaabHistory(
      client,
      board.league,
      board.rosters,
      nfl.season,
      loaded.catalog,
      budget,
      now,
    );
    const users = await client.getLeagueUsers(board.league.league_id).catch(() => []);
    leagues.push(
      await evaluateLeague({
        league: board.league,
        rosters: board.rosters,
        userId,
        userStarters: board.starters,
        catalog: loaded.catalog,
        projections,
        trending24: countMap(trending24),
        trending72: countMap(trending72),
        trendingIcon: iconIds,
        seasonStats,
        recentStats,
        owned,
        usePpg,
        history,
        playingTeams: new Set(buildTeamSchedule(scores, now).keys()),
        ranks,
        users,
        client,
        season: nfl.season,
        week,
      }),
    );
  }

  return { week, checkedAt: now, leagues };
}
