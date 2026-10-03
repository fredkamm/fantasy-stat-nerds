import type { InjuriesResponse } from "../../shared/api/injuries";
import { compareLeagueOrder } from "../discovery/service";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import type { SleeperLeague } from "../sleeper/schemas/league";
import { checkInjuries } from "./rules";

const ROSTER_CONCURRENCY = 4;
const FRESH = { skipCache: true } as const;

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

export async function assembleInjuries(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
  focusLeagueId: string | null = null,
): Promise<InjuriesResponse> {
  const state = await client.getNflState();
  const week = currentWeek(state);
  const season = state.league_season || state.season || null;
  if (!week || !season) {
    return { week: null, checkedAt: now, leagues: [] };
  }

  const [leagues, catalog] = await Promise.all([
    client.getUserLeagues(userId, season),
    getCachedPlayerCatalog(client, { now }),
  ]);

  const active = leagues
    .filter((league) => !isBestBall(league))
    .map((league) => ({
      league,
      displayOrder: league.display_order ?? null,
      name: league.name ?? null,
    }))
    .sort(compareLeagueOrder);

  const scoped = focusLeagueId
    ? active.filter(({ league }) => league.league_id === focusLeagueId)
    : active;
  const rosterOptions = focusLeagueId ? FRESH : undefined;

  const checked = await client.mapWithConcurrency(
    scoped,
    ROSTER_CONCURRENCY,
    async ({ league }) => {
      const [rosters, matchups] = await Promise.all([
        client.getLeagueRosters(league.league_id, rosterOptions),
        client.getLeagueMatchups(league.league_id, week, rosterOptions),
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

      return checkInjuries({
        leagueId: league.league_id,
        name: (league.name ?? league.league_id).trim(),
        settings: league.settings ?? null,
        starters,
        players: roster?.players,
        reserve: roster?.reserve,
        taxi: roster?.taxi,
        rosterFound: Boolean(roster),
        catalog,
      });
    },
  );

  return { week, checkedAt: now, leagues: checked };
}
