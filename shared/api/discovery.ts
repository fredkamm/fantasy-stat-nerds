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
  /** True when the card came from previous_season adjacent lookup. */
  fromAdjacentSeason: boolean;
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
