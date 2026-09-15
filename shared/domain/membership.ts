import type { DataAvailability } from "./availability";
import type {
  FranchiseId,
  LeagueHistoryId,
  LeagueSeasonId,
  ManagerId,
  RosterSlotId,
} from "./ids";
import type { Franchise } from "./league";

export type ManagerParticipationRole = "primary" | "co_owner";

export type MembershipStatus = "current" | "former" | "unresolved";

/** Labels for one manager in one season — never used as durable identity. */
export type ManagerSeasonSnapshot = {
  season: string;
  leagueSeasonId: LeagueSeasonId;
  displayName: string | null;
  username: string | null;
  teamName: string | null;
  avatar: string | null;
  rosterSlotId: RosterSlotId | null;
  franchiseId: FranchiseId | null;
  role: ManagerParticipationRole;
  isCommissioner: boolean;
};

/**
 * Person-scoped career participation across the assembled league history.
 * Identity is always managerId (Sleeper user_id).
 */
export type ResolvedManager = {
  managerId: ManagerId;
  currentUsername: string | null;
  currentDisplayName: string | null;
  currentAvatar: string | null;
  membershipStatus: MembershipStatus;
  /** Chronological season snapshots (oldest → newest). */
  seasons: ManagerSeasonSnapshot[];
  /** Seasons as primary owner — used for default manager record attribution. */
  primarySeasons: string[];
  /** Seasons as co-owner only (displayed; must not duplicate wins). */
  coOwnerSeasons: string[];
};

export type FranchiseContinuityMethod = "roster_slot_adjacent";

export type FranchiseConfidence = "high" | "medium" | "low";

export type FranchiseOwnerChange = {
  fromSeason: string;
  toSeason: string;
  fromManagerId: ManagerId | null;
  toManagerId: ManagerId | null;
};

export type ResolvedFranchise = Franchise & {
  continuityMethod: FranchiseContinuityMethod;
  confidence: FranchiseConfidence;
  ownerChanges: FranchiseOwnerChange[];
};

export type VacantRoster = {
  season: string;
  leagueSeasonId: LeagueSeasonId;
  rosterSlotId: RosterSlotId;
  franchiseId: FranchiseId | null;
  availability: DataAvailability;
};

export type LeagueMembershipResolution = {
  leagueHistoryId: LeagueHistoryId;
  requestedLeagueId: LeagueSeasonId;
  tipSeason: string | null;
  managers: ResolvedManager[];
  franchises: ResolvedFranchise[];
  currentManagerIds: ManagerId[];
  formerManagerIds: ManagerId[];
  vacantRosters: VacantRoster[];
  warnings: string[];
};

/** Alumni who were only co-owners never owned a team — omit them from the directory. */
export function includeInMemberDirectory(manager: {
  membershipStatus: MembershipStatus;
  primarySeasons: readonly string[];
}): boolean {
  if (manager.membershipStatus === "former") {
    return manager.primarySeasons.length > 0;
  }
  return true;
}
