import type { SleeperClient } from "../sleeper/client";
import type { RequestMemo } from "./memo";

/** Memoized wrappers so one flow never repeats the same Sleeper path. */
export function createMemoizedSleeper(client: SleeperClient, memo: RequestMemo) {
  return {
    getLeague: (leagueId: string) =>
      memo.run(`league:${leagueId}`, () => client.getLeague(leagueId)),
    getLeagueUsers: (leagueId: string) =>
      memo.run(`leagueUsers:${leagueId}`, () => client.getLeagueUsers(leagueId)),
    getLeagueRosters: (leagueId: string) =>
      memo.run(`leagueRosters:${leagueId}`, () => client.getLeagueRosters(leagueId)),
    getLeagueMatchups: (leagueId: string, week: number) =>
      memo.run(`matchups:${leagueId}:${week}`, () =>
        client.getLeagueMatchups(leagueId, week),
      ),
    getWinnersBracket: (leagueId: string) =>
      memo.run(`winnersBracket:${leagueId}`, () => client.getWinnersBracket(leagueId)),
    getLosersBracket: (leagueId: string) =>
      memo.run(`losersBracket:${leagueId}`, () => client.getLosersBracket(leagueId)),
    getLeagueDrafts: (leagueId: string) =>
      memo.run(`leagueDrafts:${leagueId}`, () => client.getLeagueDrafts(leagueId)),
    getDraft: (draftId: string) =>
      memo.run(`draft:${draftId}`, () => client.getDraft(draftId)),
    getDraftPicks: (draftId: string) =>
      memo.run(`draftPicks:${draftId}`, () => client.getDraftPicks(draftId)),
    getDraftTradedPicks: (draftId: string) =>
      memo.run(`draftTradedPicks:${draftId}`, () => client.getDraftTradedPicks(draftId)),
    getLeagueTradedPicks: (leagueId: string) =>
      memo.run(`leagueTradedPicks:${leagueId}`, () =>
        client.getLeagueTradedPicks(leagueId),
      ),
    getLeagueTransactions: (leagueId: string, round: number) =>
      memo.run(`transactions:${leagueId}:${round}`, () =>
        client.getLeagueTransactions(leagueId, round),
      ),
    getNflState: () => memo.run("nflState", () => client.getNflState()),
    mapWithConcurrency: client.mapWithConcurrency.bind(client),
  };
}

export type MemoizedSleeper = ReturnType<typeof createMemoizedSleeper>;
