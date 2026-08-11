/**
 * Public membership / franchise resolution DTOs.
 * Request-scoped only — no application database.
 */

export type MembershipStatusDto = "current" | "former" | "unresolved";
export type ManagerParticipationRoleDto = "primary" | "co_owner";
export type FranchiseConfidenceDto = "high" | "medium" | "low";

export type ManagerSeasonSnapshotDto = {
  season: string;
  leagueSeasonId: string;
  displayName: string | null;
  username: string | null;
  teamName: string | null;
  avatar: string | null;
  rosterSlotId: number | null;
  franchiseId: string | null;
  role: ManagerParticipationRoleDto;
  isCommissioner: boolean;
};

export type ResolvedManagerDto = {
  managerId: string;
  currentUsername: string | null;
  currentDisplayName: string | null;
  currentAvatar: string | null;
  membershipStatus: MembershipStatusDto;
  seasons: ManagerSeasonSnapshotDto[];
  primarySeasons: string[];
  coOwnerSeasons: string[];
};

export type FranchiseOwnerChangeDto = {
  fromSeason: string;
  toSeason: string;
  fromManagerId: string | null;
  toManagerId: string | null;
};

export type ResolvedFranchiseDto = {
  franchiseId: string;
  rosterSlotId: number;
  continuityMethod: "roster_slot_adjacent";
  confidence: FranchiseConfidenceDto;
  seasons: Array<{
    season: string;
    leagueSeasonId: string;
    rosterSlotId: number;
    managerId: string | null;
  }>;
  ownerChanges: FranchiseOwnerChangeDto[];
};

export type VacantRosterDto = {
  season: string;
  leagueSeasonId: string;
  rosterSlotId: number;
  franchiseId: string | null;
};

export type LeagueMembershipResolutionDto = {
  leagueHistoryId: string;
  requestedLeagueId: string;
  tipSeason: string | null;
  managers: ResolvedManagerDto[];
  franchises: ResolvedFranchiseDto[];
  currentManagerIds: string[];
  formerManagerIds: string[];
  vacantRosters: VacantRosterDto[];
  warnings: string[];
};
