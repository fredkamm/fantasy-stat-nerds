import { mapWithConcurrency } from "./concurrency";
import type { SleeperHttpOptions } from "./http";
import { SleeperHttpClient } from "./http";
import { parseArrayWithSchema, parseWithSchema } from "./parse";
import {
  sleeperDraftPickSchema,
  sleeperDraftSchema,
  sleeperTradedPickSchema,
} from "./schemas/draft";
import {
  nflStateSchema,
  sleeperLeagueSchema,
  sleeperLeagueUserSchema,
  sleeperRosterSchema,
} from "./schemas/league";
import { sleeperBracketGameSchema, sleeperMatchupSchema } from "./schemas/matchup";
import { sleeperPlayersMapSchema } from "./schemas/player";
import { sleeperTransactionSchema } from "./schemas/transaction";
import { sleeperUserSchema } from "./schemas/user";

export class SleeperClient {
  private readonly http: SleeperHttpClient;

  constructor(options: SleeperHttpOptions = {}) {
    this.http = new SleeperHttpClient(options);
  }

  /** GET /user/{username_or_user_id} */
  async getUser(usernameOrUserId: string) {
    const endpoint = "GET /user/{username_or_user_id}";
    const result = await this.http.getJson(
      `/user/${encodeURIComponent(usernameOrUserId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperUserSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /user/{user_id}/leagues/nfl/{season} */
  async getUserLeagues(userId: string, season: string) {
    const endpoint = "GET /user/{user_id}/leagues/nfl/{season}";
    const result = await this.http.getJson(
      `/user/${encodeURIComponent(userId)}/leagues/nfl/${encodeURIComponent(season)}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperLeagueSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id} */
  async getLeague(leagueId: string) {
    const endpoint = "GET /league/{league_id}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperLeagueSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/users */
  async getLeagueUsers(leagueId: string) {
    const endpoint = "GET /league/{league_id}/users";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/users`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperLeagueUserSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/rosters */
  async getLeagueRosters(leagueId: string) {
    const endpoint = "GET /league/{league_id}/rosters";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/rosters`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperRosterSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/matchups/{week} */
  async getLeagueMatchups(leagueId: string, week: number) {
    const endpoint = "GET /league/{league_id}/matchups/{week}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/matchups/${week}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperMatchupSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/winners_bracket */
  async getWinnersBracket(leagueId: string) {
    const endpoint = "GET /league/{league_id}/winners_bracket";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/winners_bracket`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperBracketGameSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/losers_bracket */
  async getLosersBracket(leagueId: string) {
    const endpoint = "GET /league/{league_id}/losers_bracket";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/losers_bracket`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperBracketGameSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/drafts */
  async getLeagueDrafts(leagueId: string) {
    const endpoint = "GET /league/{league_id}/drafts";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/drafts`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperDraftSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /draft/{draft_id} */
  async getDraft(draftId: string) {
    const endpoint = "GET /draft/{draft_id}";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperDraftSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /draft/{draft_id}/picks */
  async getDraftPicks(draftId: string) {
    const endpoint = "GET /draft/{draft_id}/picks";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}/picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperDraftPickSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /draft/{draft_id}/traded_picks */
  async getDraftTradedPicks(draftId: string) {
    const endpoint = "GET /draft/{draft_id}/traded_picks";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}/traded_picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTradedPickSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/traded_picks */
  async getLeagueTradedPicks(leagueId: string) {
    const endpoint = "GET /league/{league_id}/traded_picks";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/traded_picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTradedPickSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /league/{league_id}/transactions/{round} */
  async getLeagueTransactions(leagueId: string, round: number) {
    const endpoint = "GET /league/{league_id}/transactions/{round}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/transactions/${round}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTransactionSchema, raw, endpoint),
    );
    return result.data;
  }

  /** GET /state/nfl */
  async getNflState() {
    const endpoint = "GET /state/nfl";
    const result = await this.http.getJson(`/state/nfl`, endpoint, (raw) =>
      parseWithSchema(nflStateSchema, raw, endpoint),
    );
    return result.data;
  }

  /**
   * GET /players/nfl
   * Large payload (~10MB+). Call sparingly; prefer short-lived caching in later phases.
   */
  async getNflPlayers() {
    const endpoint = "GET /players/nfl";
    const result = await this.http.getJson(`/players/nfl`, endpoint, (raw) =>
      parseWithSchema(sleeperPlayersMapSchema, raw, endpoint),
    );
    return result.data;
  }

  /** Helper for bounded parallel Sleeper calls within one Worker request. */
  mapWithConcurrency<T, R>(
    items: readonly T[],
    concurrency: number,
    mapper: (item: T, index: number) => Promise<R>,
  ): Promise<R[]> {
    return mapWithConcurrency(items, concurrency, mapper);
  }
}

export type { SleeperHttpOptions };
