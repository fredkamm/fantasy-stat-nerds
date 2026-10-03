import { SLEEPER_ROOT } from "./constants";
import { mapWithConcurrency } from "./concurrency";
import type { SleeperFetchOptions, SleeperHttpOptions } from "./http";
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
import {
  sleeperResearchSchema,
  sleeperStatMapSchema,
  sleeperTrendingSchema,
  sleeperWeekScoreSchema,
} from "./schemas/week";
import { sleeperTransactionSchema } from "./schemas/transaction";
import { sleeperUserSchema } from "./schemas/user";

export class SleeperClient {
  private readonly http: SleeperHttpClient;

  constructor(options: SleeperHttpOptions = {}) {
    this.http = new SleeperHttpClient(options);
  }

  /** GET /user/{username_or_user_id} */
  async getUser(usernameOrUserId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /user/{username_or_user_id}";
    const result = await this.http.getJson(
      `/user/${encodeURIComponent(usernameOrUserId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperUserSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /user/{user_id}/leagues/nfl/{season} */
  async getUserLeagues(userId: string, season: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /user/{user_id}/leagues/nfl/{season}";
    const result = await this.http.getJson(
      `/user/${encodeURIComponent(userId)}/leagues/nfl/${encodeURIComponent(season)}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperLeagueSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id} */
  async getLeague(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperLeagueSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/users */
  async getLeagueUsers(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/users";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/users`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperLeagueUserSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/rosters */
  async getLeagueRosters(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/rosters";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/rosters`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperRosterSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/matchups/{week} */
  async getLeagueMatchups(leagueId: string, week: number, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/matchups/{week}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/matchups/${week}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperMatchupSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/winners_bracket */
  async getWinnersBracket(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/winners_bracket";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/winners_bracket`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperBracketGameSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/losers_bracket */
  async getLosersBracket(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/losers_bracket";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/losers_bracket`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperBracketGameSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/drafts */
  async getLeagueDrafts(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/drafts";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/drafts`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperDraftSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /draft/{draft_id} */
  async getDraft(draftId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /draft/{draft_id}";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperDraftSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /draft/{draft_id}/picks */
  async getDraftPicks(draftId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /draft/{draft_id}/picks";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}/picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperDraftPickSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /draft/{draft_id}/traded_picks */
  async getDraftTradedPicks(draftId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /draft/{draft_id}/traded_picks";
    const result = await this.http.getJson(
      `/draft/${encodeURIComponent(draftId)}/traded_picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTradedPickSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/traded_picks */
  async getLeagueTradedPicks(leagueId: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /league/{league_id}/traded_picks";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/traded_picks`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTradedPickSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /league/{league_id}/transactions/{round} */
  async getLeagueTransactions(
    leagueId: string,
    round: number,
    options?: SleeperFetchOptions,
  ) {
    const endpoint = "GET /league/{league_id}/transactions/{round}";
    const result = await this.http.getJson(
      `/league/${encodeURIComponent(leagueId)}/transactions/${round}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperTransactionSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /scores/nfl/regular/{season}/{week} */
  async getWeekScores(season: string, week: number, options?: SleeperFetchOptions) {
    const endpoint = "GET /scores/nfl/regular/{season}/{week}";
    const result = await this.http.getJson(
      `/scores/nfl/regular/${encodeURIComponent(season)}/${week}`,
      endpoint,
      (raw) => parseArrayWithSchema(sleeperWeekScoreSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /projections/nfl/regular/{season}/{week} */
  async getWeekProjections(season: string, week: number, options?: SleeperFetchOptions) {
    const endpoint = "GET /projections/nfl/regular/{season}/{week}";
    const result = await this.http.getJson(
      `/projections/nfl/regular/${encodeURIComponent(season)}/${week}`,
      endpoint,
      (raw) => parseWithSchema(sleeperStatMapSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /stats/nfl/regular/{season}/{week} */
  async getWeekStats(season: string, week: number, options?: SleeperFetchOptions) {
    const endpoint = "GET /stats/nfl/regular/{season}/{week}";
    const result = await this.http.getJson(
      `/stats/nfl/regular/${encodeURIComponent(season)}/${week}`,
      endpoint,
      (raw) => parseWithSchema(sleeperStatMapSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /stats/nfl/regular/{season} */
  async getSeasonStats(season: string, options?: SleeperFetchOptions) {
    const endpoint = "GET /stats/nfl/regular/{season}";
    const result = await this.http.getJson(
      `/stats/nfl/regular/${encodeURIComponent(season)}`,
      endpoint,
      (raw) => parseWithSchema(sleeperStatMapSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /players/nfl/trending/add */
  async getTrendingAdds(
    lookbackHours: number,
    limit: number,
    options?: SleeperFetchOptions,
  ) {
    const endpoint = "GET /players/nfl/trending/add";
    const result = await this.http.getJson(
      `/players/nfl/trending/add?lookback_hours=${lookbackHours}&limit=${limit}`,
      endpoint,
      (raw) => parseWithSchema(sleeperTrendingSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /players/nfl/research/{season_type}/{season}/{week} */
  async getResearch(
    seasonType: string,
    season: string,
    week: number,
    options?: SleeperFetchOptions,
  ) {
    const endpoint = "GET /players/nfl/research/{season_type}/{season}/{week}";
    const kind = ["regular", "post", "pre", "off"].includes(seasonType)
      ? seasonType
      : "regular";
    const result = await this.http.getJson(
      `${SLEEPER_ROOT}/players/nfl/research/${kind}/${encodeURIComponent(season)}/${week}`,
      endpoint,
      (raw) => parseWithSchema(sleeperResearchSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /** GET /state/nfl */
  async getNflState(options?: SleeperFetchOptions) {
    const endpoint = "GET /state/nfl";
    const result = await this.http.getJson(
      `/state/nfl`,
      endpoint,
      (raw) => parseWithSchema(nflStateSchema, raw, endpoint),
      options,
    );
    return result.data;
  }

  /**
   * GET /players/nfl
   * Large payload (~10MB+). Origin-cached for 1 hour when Cache API is available.
   */
  async getNflPlayers(options?: SleeperFetchOptions) {
    const endpoint = "GET /players/nfl";
    const result = await this.http.getJson(
      `/players/nfl`,
      endpoint,
      (raw) => parseWithSchema(sleeperPlayersMapSchema, raw, endpoint),
      options,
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
