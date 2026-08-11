/** Stable person identity — always Sleeper user_id, never username/display/team/roster. */
export type ManagerId = string;

/** Season-scoped Sleeper league id. */
export type LeagueSeasonId = string;

/** Synthetic continuing-league key inferred at runtime (not persisted). */
export type LeagueHistoryId = string;

/** Synthetic franchise key inferred at runtime from roster continuity (not persisted). */
export type FranchiseId = string;

export type PlayerId = string;
export type DraftId = string;
export type RosterSlotId = number;
