import type { DataAvailability } from "./availability";
import type {
  FranchiseId,
  LeagueHistoryId,
  LeagueSeasonId,
  ManagerId,
  RosterSlotId,
} from "./ids";

export type LeagueSummary = {
  leagueSeasonId: LeagueSeasonId;
  name: string | null;
  season: string | null;
  status: string | null;
  sport: string | null;
  seasonType: string | null;
  totalRosters: number | null;
  previousLeagueSeasonId: LeagueSeasonId | null;
  draftId: string | null;
  avatar: string | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type LeagueSeason = LeagueSummary & {
  settings: Record<string, unknown> | null;
  scoringSettings: Record<string, unknown> | null;
  rosterPositions: string[] | null;
};

/** Continuing multi-season league series inferred via previous_league_id links. */
export type LeagueHistory = {
  leagueHistoryId: LeagueHistoryId;
  seasons: LeagueSeason[];
  availability: DataAvailability;
};

export type SeasonMember = {
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  managerId: ManagerId;
  username: string | null;
  displayName: string | null;
  teamName: string | null;
  avatar: string | null;
  isCommissioner: boolean;
  isBot: boolean;
  availability: DataAvailability;
  raw?: unknown;
};

export type SeasonRoster = {
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  rosterSlotId: RosterSlotId;
  /** Primary owner for this season only — null if vacant/unknown. */
  managerId: ManagerId | null;
  coOwnerIds: ManagerId[];
  playerIds: string[];
  starterIds: string[];
  reserveIds: string[];
  taxiIds: string[];
  settings: Record<string, unknown> | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type FranchiseSeasonLink = {
  season: string;
  leagueSeasonId: LeagueSeasonId;
  rosterSlotId: RosterSlotId;
  managerId: ManagerId | null;
};

/**
 * Logical team slot across seasons. Runtime-only inference — not a DB row.
 * Manager stats must never be merged across different managerIds on this franchise.
 */
export type Franchise = {
  franchiseId: FranchiseId;
  leagueHistoryId: LeagueHistoryId;
  seasons: FranchiseSeasonLink[];
  availability: DataAvailability;
};
