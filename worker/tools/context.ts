import type { Player } from "../../shared/domain/player";
import { compareLeagueOrder } from "../discovery/service";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import type { NflState, SleeperLeague, SleeperRoster } from "../sleeper/schemas/league";

const ROSTER_CONCURRENCY = 4;
const FRESH = { skipCache: true } as const;

export type ToolBoard = {
  league: SleeperLeague;
  starters: string[];
  players: string[] | null | undefined;
  reserve: string[] | null | undefined;
  taxi: string[] | null | undefined;
  rosterFound: boolean;
  rosters: SleeperRoster[];
};

function currentWeek(state: NflState): number | null {
  const week = state.display_week || state.week;
  return week ? week : null;
}

function isBestBall(league: SleeperLeague): boolean {
  return Boolean(league.settings?.best_ball);
}

export async function readNflWeek(
  client: SleeperClient,
): Promise<{ week: number; season: string } | null> {
  const state = await client.getNflState();
  const week = currentWeek(state);
  const season = state.league_season || state.season || null;
  if (!week || !season) return null;
  return { week, season };
}

/** Leagues, rosters, player catalog, and the current week for a linked Sleeper user. */
export async function loadToolBoards(
  client: SleeperClient,
  userId: string,
  week: number,
  season: string,
  now: number,
  focusLeagueId: string | null,
): Promise<{ catalog: ReadonlyMap<string, Player>; boards: ToolBoard[] }> {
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

  const boards = await client.mapWithConcurrency(
    scoped,
    ROSTER_CONCURRENCY,
    async ({ league }): Promise<ToolBoard> => {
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

      return {
        league,
        starters,
        players: roster?.players,
        reserve: roster?.reserve,
        taxi: roster?.taxi,
        rosterFound: Boolean(roster),
        rosters,
      };
    },
  );

  return { catalog, boards };
}
