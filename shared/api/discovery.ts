/**
 * Public Worker ↔ SPA contracts for username discovery.
 * Request-scoped only — not persisted to an application database.
 */

export type DiscoveryUser = {
  managerId: string;
  username: string | null;
  displayName: string | null;
  avatar: string | null;
  avatarUrl: string | null;
};

export type DiscoveryLeagueCard = {
  leagueSeasonId: string;
  name: string | null;
  season: string | null;
  status: string | null;
  sport: string | null;
  totalRosters: number | null;
  avatar: string | null;
  avatarUrl: string | null;
  /** Present only when Sleeper settings.type maps reliably. */
  leagueType: "Redraft" | "Keeper" | "Dynasty" | null;
  previousLeagueSeasonId: string | null;
  /**
   * Position in the user's Sleeper app league list (lower first).
   * Null when this card did not come from that list.
   */
  displayOrder: number | null;
  /** True when the card came from previous_season adjacent lookup. */
  fromAdjacentSeason: boolean;
  /**
   * Seasons this manager owned a roster in the previous_league_id chain.
   * Null when not computed for this response.
   */
  seasonsParticipated: number | null;
  /**
   * How many seasons exist in the previous_league_id chain (league age).
   * Null when not computed for this response.
   */
  leagueAgeYears: number | null;
  /**
   * Titles this manager won in this league's previous_league_id chain.
   * Null when not computed for this response.
   */
  championships: number | null;
  /**
   * Runner-up finishes (championship-game losses) in this league's chain.
   * Null when not computed for this response.
   */
  runnerUpFinishes: number | null;
  /**
   * Season years this manager owned a roster in this league's chain.
   * Null when not computed for this response.
   */
  participationSeasons: string[] | null;
  /**
   * Reception scoring from scoring_settings.rec when it maps cleanly.
   * Null when missing or a non-standard custom value.
   */
  receptionScoring: "PPR" | "Half PPR" | "Standard" | null;
  /**
   * True when roster_positions includes SUPER_FLEX.
   * Null when roster positions are unavailable.
   */
  isSuperflex: boolean | null;
  /**
   * True when scoring_settings.bonus_rec_te is a positive TE premium.
   * Null when scoring settings are unavailable.
   */
  isTePremium: boolean | null;
  /**
   * Searched user's roster settings for this season.
   * Null when rosters failed, the user has no roster, or the record is 0-0.
   */
  wins: number | null;
  losses: number | null;
  ties: number | null;
  /** Rounded fpts + fpts_decimal / 100. Null in the same cases as wins. */
  pointsFor: number | null;
  /** 1-based standing. Null in the same cases as wins. */
  seed: number | null;
};

export type DiscoveryResponse = {
  user: DiscoveryUser;
  nflSeason: string | null;
  previousNflSeason: string | null;
  leagues: DiscoveryLeagueCard[];
  notes: string[];
};

export type LeagueSummaryResponse = {
  league: DiscoveryLeagueCard;
  historyImport: {
    status: "assembled_on_request";
    message: string;
  };
};

export type PublicApiError = {
  error: string;
  message: string;
  endpoint?: string;
};
