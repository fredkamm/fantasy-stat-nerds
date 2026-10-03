import type { InjuriesResponse } from "../../shared/api/injuries";
import type { SleeperClient } from "../sleeper/client";
import { loadToolBoards, readNflWeek } from "../tools/context";
import { checkInjuries } from "./rules";

export async function assembleInjuries(
  client: SleeperClient,
  userId: string,
  now = Date.now(),
  focusLeagueId: string | null = null,
): Promise<InjuriesResponse> {
  const nfl = await readNflWeek(client);
  if (!nfl) return { week: null, checkedAt: now, leagues: [] };

  const loaded = await loadToolBoards(
    client,
    userId,
    nfl.week,
    nfl.season,
    now,
    focusLeagueId,
  );

  const leagues = loaded.boards.map((board) =>
    checkInjuries({
      leagueId: board.league.league_id,
      name: (board.league.name ?? board.league.league_id).trim(),
      settings: board.league.settings ?? null,
      starters: board.starters,
      players: board.players,
      reserve: board.reserve,
      taxi: board.taxi,
      rosterFound: board.rosterFound,
      catalog: loaded.catalog,
    }),
  );

  return { week: nfl.week, checkedAt: now, leagues };
}
