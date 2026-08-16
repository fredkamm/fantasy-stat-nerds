import type { SleeperFetchOptions } from "../sleeper/http";
import type { SleeperClient } from "../sleeper/client";
import type { RequestMemo } from "./memo";

/** Memoized wrappers so one flow never repeats the same Sleeper path. */
export function createMemoizedSleeper(client: SleeperClient, memo: RequestMemo) {
  return {
    getLeague: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`league:${leagueId}`, () => client.getLeague(leagueId, options)),
    getLeagueUsers: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`leagueUsers:${leagueId}`, () => client.getLeagueUsers(leagueId, options)),
    getLeagueRosters: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`leagueRosters:${leagueId}`, () =>
        client.getLeagueRosters(leagueId, options),
      ),
    getLeagueMatchups: (leagueId: string, week: number, options?: SleeperFetchOptions) =>
      memo.run(`matchups:${leagueId}:${week}`, () =>
        client.getLeagueMatchups(leagueId, week, options),
      ),
    getWinnersBracket: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`winnersBracket:${leagueId}`, () =>
        client.getWinnersBracket(leagueId, options),
      ),
    getLosersBracket: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`losersBracket:${leagueId}`, () =>
        client.getLosersBracket(leagueId, options),
      ),
    getLeagueDrafts: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`leagueDrafts:${leagueId}`, () =>
        client.getLeagueDrafts(leagueId, options),
      ),
    getDraft: (draftId: string, options?: SleeperFetchOptions) =>
      memo.run(`draft:${draftId}`, () => client.getDraft(draftId, options)),
    getDraftPicks: (draftId: string, options?: SleeperFetchOptions) =>
      memo.run(`draftPicks:${draftId}`, () => client.getDraftPicks(draftId, options)),
    getDraftTradedPicks: (draftId: string, options?: SleeperFetchOptions) =>
      memo.run(`draftTradedPicks:${draftId}`, () =>
        client.getDraftTradedPicks(draftId, options),
      ),
    getLeagueTradedPicks: (leagueId: string, options?: SleeperFetchOptions) =>
      memo.run(`leagueTradedPicks:${leagueId}`, () =>
        client.getLeagueTradedPicks(leagueId, options),
      ),
    getLeagueTransactions: (
      leagueId: string,
      round: number,
      options?: SleeperFetchOptions,
    ) =>
      memo.run(`transactions:${leagueId}:${round}`, () =>
        client.getLeagueTransactions(leagueId, round, options),
      ),
    getNflState: (options?: SleeperFetchOptions) =>
      memo.run("nflState", () => client.getNflState(options)),
    mapWithConcurrency: client.mapWithConcurrency.bind(client),
  };
}

export type MemoizedSleeper = ReturnType<typeof createMemoizedSleeper>;
