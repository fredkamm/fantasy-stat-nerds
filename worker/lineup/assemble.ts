import type { LineupResponse } from "../../shared/api/lineup";
import { compareLeagueOrder } from "../discovery/service";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import type { SleeperLeague } from "../sleeper/schemas/league";
import type { SleeperStatMap } from "../sleeper/schemas/week";
import { checkLeague } from "./rules";
import { buildTeamSchedule } from "./schedule";

const ROSTER_CONCURRENCY = 4;

function currentWeek(state: {
  display_week?: number | null;
  week?: number | null;
}): number | null {
  const week = state.display_week || state.week;
  return week ? week : null;
}

function isBestBall(league: SleeperLeague): boolean {
  return Boolean(league.settings?.best_ball);
}

export async function assembleLineup(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
): Promise<LineupResponse> {
  const state = await client.getNflState();
  const week = currentWeek(state);
  const season = state.league_season || state.season || null;
  if (!week || !season) {
    return { week: null, checkedAt: now, projectionsAvailable: true, leagues: [] };
  }

  const leaguesPromise = client.getUserLeagues(userId, season);
  const playersPromise = getCachedPlayerCatalog(client, { now });
  const scoresPromise = client.getWeekScores(season, week);
  const projectionsPromise = client.getWeekProjections(season, week).catch(() => null);

  const [leagues, catalog, scores, projections] = await Promise.all([
    leaguesPromise,
    playersPromise,
    scoresPromise,
    projectionsPromise,
  ]);

  const projectionsAvailable = projections != null && Object.keys(projections).length > 0;
  const schedule = buildTeamSchedule(scores, now);
  const active = leagues
    .filter((league) => !isBestBall(league))
    .map((league) => ({
      league,
      displayOrder: league.display_order ?? null,
      name: league.name ?? null,
    }))
    .sort(compareLeagueOrder);

  const checked = await client.mapWithConcurrency(
    active,
    ROSTER_CONCURRENCY,
    async ({ league }) => {
      const [rosters, matchups] = await Promise.all([
        client.getLeagueRosters(league.league_id),
        client.getLeagueMatchups(league.league_id, week),
      ]);
      const roster = rosters.find(
        (row) => row.owner_id === userId || (row.co_owners ?? []).includes(userId),
      );
      const matchup = roster
        ? matchups.find((row) => row.roster_id === roster.roster_id)
        : undefined;
      const matchupStarters = matchup?.starters;
      const starters =
        matchupStarters && matchupStarters.length > 0
          ? matchupStarters
          : (roster?.starters ?? []);

      return checkLeague({
        leagueId: league.league_id,
        name: (league.name ?? league.league_id).trim(),
        rosterPositions: league.roster_positions,
        scoring: league.scoring_settings ?? null,
        starters,
        players: roster?.players,
        reserve: roster?.reserve,
        taxi: roster?.taxi,
        rosterFound: Boolean(roster),
        catalog,
        projections: projectionsAvailable ? (projections as SleeperStatMap) : null,
        projectionsAvailable,
        schedule,
        priorWeeks: [],
      });
    },
  );

  return {
    week,
    checkedAt: now,
    projectionsAvailable,
    leagues: checked,
  };
}
