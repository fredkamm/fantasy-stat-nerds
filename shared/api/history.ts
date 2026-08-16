/**
 * Public Worker ↔ SPA contracts for runtime league-history assembly.
 * Request-scoped only — Fantasy Stat Nerds has no application database.
 * Sleeper is the source of truth; history is fetched, normalized, and discarded.
 */

export type HistoryEndpointGroup =
  | "leagueIdentityData"
  | "leagueMemberData"
  | "matchupHistoryData"
  | "playoffData"
  | "draftData"
  | "transactionHistoryData"
  | "settingsHistoryData";

export type HistorySeasonRole = "requested" | "historical";

export type HistoryRequestEntry = {
  key: string;
  calls: number;
};

export type HistoryRequestSummary = {
  totalCalls: number;
  uniqueKeys: number;
  dedupedHits: number;
  entries: HistoryRequestEntry[];
};

export type AssembledSeasonSummary = {
  leagueSeasonId: string;
  season: string | null;
  name: string | null;
  status: string | null;
  totalRosters: number | null;
  previousLeagueSeasonId: string | null;
  role: HistorySeasonRole;
  isCurrentSeason: boolean;
  groupsLoaded: HistoryEndpointGroup[];
  warnings: string[];
  /** Present when leagueMemberData loaded. */
  memberCount: number | null;
  rosterCount: number | null;
  /** Present when matchupHistoryData loaded. */
  matchupWeekCount: number | null;
  /** Sleeper settings.playoff_teams when present. */
  playoffTeams: number | null;
  /** Present when playoffData loaded. */
  winnersBracketGames: number | null;
  losersBracketGames: number | null;
  /** Present when draftData loaded. */
  draftCount: number | null;
  /** Present when transactionHistoryData loaded. */
  transactionRoundCount: number | null;
};

export type AssembledLeagueHistoryResponse = {
  leagueHistoryId: string;
  requestedLeagueId: string;
  seasons: AssembledSeasonSummary[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
  /** Inspectable in development / debugging. */
  chainStoppedReason: string | null;
  /** Present when leagueMemberData was loaded for enough seasons. */
  membership: import("./membership").LeagueMembershipResolutionDto | null;
};
