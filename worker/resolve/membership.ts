import { partial, unavailable } from "../../shared/domain/availability";
import type {
  FranchiseOwnerChange,
  LeagueMembershipResolution,
  ManagerSeasonSnapshot,
  ResolvedFranchise,
  ResolvedManager,
  VacantRoster,
} from "../../shared/domain/membership";
import type { SeasonMember, SeasonRoster } from "../../shared/domain/league";
import type { FranchiseId, LeagueHistoryId, LeagueSeasonId, ManagerId } from "../../shared/domain/ids";
import {
  inferFranchisesFromRosterContinuity,
  type SeasonRosterSlice,
} from "../normalize/franchise";

export type MembershipSeasonInput = {
  season: string;
  leagueSeasonId: LeagueSeasonId;
  isTip: boolean;
  members: SeasonMember[];
  rosters: SeasonRoster[];
};

/**
 * Resolve managers, franchises, and current vs former membership entirely in memory.
 * Manager identity is always Sleeper user_id. Franchise continuity uses roster_id only.
 */
export function resolveLeagueMembership(input: {
  leagueHistoryId: LeagueHistoryId;
  requestedLeagueId: LeagueSeasonId;
  seasons: MembershipSeasonInput[];
}): LeagueMembershipResolution {
  const warnings: string[] = [];
  const chronological = [...input.seasons].sort((a, b) =>
    a.season.localeCompare(b.season),
  );

  if (chronological.length === 0) {
    return {
      leagueHistoryId: input.leagueHistoryId,
      requestedLeagueId: input.requestedLeagueId,
      tipSeason: null,
      managers: [],
      franchises: [],
      currentManagerIds: [],
      formerManagerIds: [],
      vacantRosters: [],
      warnings: ["No seasons available for membership resolution."],
    };
  }

  const tip =
    chronological.find((season) => season.isTip) ?? chronological[chronological.length - 1];

  const slices: SeasonRosterSlice[] = chronological.map((season) => ({
    season: season.season,
    leagueSeasonId: season.leagueSeasonId,
    rosters: season.rosters,
  }));

  const baseFranchises = inferFranchisesFromRosterContinuity(slices, {
    leagueHistoryId: input.leagueHistoryId,
  });

  const franchiseBySlot = new Map<number, ResolvedFranchise>();
  for (const franchise of baseFranchises) {
    const slot = franchise.seasons[0]?.rosterSlotId;
    if (slot == null) continue;
    const confidence = scoreFranchiseConfidence(franchise.seasons.length, chronological.length);
    const ownerChanges = detectOwnerChanges(franchise.seasons);
    franchiseBySlot.set(slot, {
      ...franchise,
      continuityMethod: "roster_slot_adjacent",
      confidence,
      ownerChanges,
    });
  }

  // Franchises for historical-only roster slots not present on tip
  for (const season of chronological) {
    for (const roster of season.rosters) {
      if (franchiseBySlot.has(roster.rosterSlotId)) continue;
      const franchiseId =
        `franchise:${input.leagueHistoryId}:slot:${roster.rosterSlotId}` as FranchiseId;
      franchiseBySlot.set(roster.rosterSlotId, {
        franchiseId,
        leagueHistoryId: input.leagueHistoryId,
        seasons: [
          {
            season: season.season,
            leagueSeasonId: season.leagueSeasonId,
            rosterSlotId: roster.rosterSlotId,
            managerId: roster.managerId,
          },
        ],
        availability: partial(
          ["partial_historical_chain"],
          `Roster slot ${roster.rosterSlotId} not present on tip season`,
        ),
        continuityMethod: "roster_slot_adjacent",
        confidence: "low",
        ownerChanges: [],
      });
    }
  }

  const franchises = [...franchiseBySlot.values()].sort(
    (a, b) =>
      (a.seasons[0]?.rosterSlotId ?? 0) - (b.seasons[0]?.rosterSlotId ?? 0),
  );

  const memberBySeasonManager = new Map<string, SeasonMember>();
  for (const season of chronological) {
    for (const member of season.members) {
      if (!member.managerId) {
        warnings.push(`Missing user entry skipped in ${season.season}.`);
        continue;
      }
      memberBySeasonManager.set(`${season.leagueSeasonId}:${member.managerId}`, member);
    }
  }

  type Acc = {
    snapshots: ManagerSeasonSnapshot[];
    primary: Set<string>;
    coOwner: Set<string>;
  };
  const byManager = new Map<ManagerId, Acc>();

  const vacantRosters: VacantRoster[] = [];

  for (const season of chronological) {
    for (const roster of season.rosters) {
      const franchiseId =
        franchiseBySlot.get(roster.rosterSlotId)?.franchiseId ?? null;

      if (!roster.managerId) {
        vacantRosters.push({
          season: season.season,
          leagueSeasonId: season.leagueSeasonId,
          rosterSlotId: roster.rosterSlotId,
          franchiseId,
          availability: unavailable("missing_field", "Roster has no owner_id"),
        });
      } else {
        ensureManager(byManager, roster.managerId);
        const member = memberBySeasonManager.get(
          `${season.leagueSeasonId}:${roster.managerId}`,
        );
        if (!member) {
          warnings.push(
            `Roster ${roster.rosterSlotId} owner ${roster.managerId} missing from league users in ${season.season}.`,
          );
        }
        byManager.get(roster.managerId)!.primary.add(season.season);
        byManager.get(roster.managerId)!.snapshots.push({
          season: season.season,
          leagueSeasonId: season.leagueSeasonId,
          displayName: member?.displayName ?? null,
          username: member?.username ?? null,
          teamName: member?.teamName ?? teamNameFromRoster(roster),
          avatar: member?.avatar ?? null,
          rosterSlotId: roster.rosterSlotId,
          franchiseId,
          role: "primary",
          isCommissioner: member?.isCommissioner ?? false,
        });
      }

      for (const coOwnerId of roster.coOwnerIds) {
        if (!coOwnerId) continue;
        if (coOwnerId === roster.managerId) continue;
        ensureManager(byManager, coOwnerId);
        const member = memberBySeasonManager.get(
          `${season.leagueSeasonId}:${coOwnerId}`,
        );
        byManager.get(coOwnerId)!.coOwner.add(season.season);
        byManager.get(coOwnerId)!.snapshots.push({
          season: season.season,
          leagueSeasonId: season.leagueSeasonId,
          displayName: member?.displayName ?? null,
          username: member?.username ?? null,
          teamName: member?.teamName ?? null,
          avatar: member?.avatar ?? null,
          rosterSlotId: roster.rosterSlotId,
          franchiseId,
          role: "co_owner",
          isCommissioner: member?.isCommissioner ?? false,
        });
      }
    }

    // Members present without roster ownership (rare) — still track as unresolved participation
    for (const member of season.members) {
      if (!member.managerId) continue;
      if (byManager.has(member.managerId)) continue;
      ensureManager(byManager, member.managerId);
      byManager.get(member.managerId)!.snapshots.push({
        season: season.season,
        leagueSeasonId: season.leagueSeasonId,
        displayName: member.displayName,
        username: member.username,
        teamName: member.teamName,
        avatar: member.avatar,
        rosterSlotId: null,
        franchiseId: null,
        role: "co_owner",
        isCommissioner: member.isCommissioner,
      });
      warnings.push(
        `Member ${member.managerId} appears in ${season.season} users without roster ownership.`,
      );
    }
  }

  const tipPrimaryIds = new Set(
    tip.rosters.map((roster) => roster.managerId).filter((id): id is string => Boolean(id)),
  );
  const tipCoOwnerIds = new Set(
    tip.rosters.flatMap((roster) => roster.coOwnerIds).filter(Boolean),
  );

  const managers: ResolvedManager[] = [...byManager.entries()].map(([managerId, acc]) => {
    const seasons = [...acc.snapshots].sort((a, b) => a.season.localeCompare(b.season));
    const latest = [...seasons].reverse()[0] ?? null;
    const tipSnapshot = [...seasons].reverse().find((snap) => snap.season === tip.season) ?? null;

    let membershipStatus: ResolvedManager["membershipStatus"] = "former";
    if (tipPrimaryIds.has(managerId) || tipCoOwnerIds.has(managerId)) {
      membershipStatus = "current";
    } else if (acc.primary.size === 0 && acc.coOwner.size === 0) {
      membershipStatus = "unresolved";
    }

    return {
      managerId,
      currentUsername: tipSnapshot?.username ?? latest?.username ?? null,
      currentDisplayName: tipSnapshot?.displayName ?? latest?.displayName ?? null,
      currentAvatar: tipSnapshot?.avatar ?? latest?.avatar ?? null,
      membershipStatus,
      seasons,
      primarySeasons: [...acc.primary].sort(),
      coOwnerSeasons: [...acc.coOwner].sort(),
    };
  });

  managers.sort((a, b) => {
    if (a.membershipStatus !== b.membershipStatus) {
      const order = { current: 0, former: 1, unresolved: 2 } as const;
      return order[a.membershipStatus] - order[b.membershipStatus];
    }
    return (a.currentDisplayName ?? a.managerId).localeCompare(
      b.currentDisplayName ?? b.managerId,
    );
  });

  const currentManagerIds = managers
    .filter((manager) => manager.membershipStatus === "current")
    .map((manager) => manager.managerId);
  const formerManagerIds = managers
    .filter((manager) => manager.membershipStatus === "former")
    .map((manager) => manager.managerId);

  // Expansion / contraction note
  const rosterCounts = chronological.map((season) => season.rosters.length);
  if (new Set(rosterCounts).size > 1) {
    warnings.push(
      `League roster count changed across seasons (${rosterCounts.join(" → ")}).`,
    );
  }

  return {
    leagueHistoryId: input.leagueHistoryId,
    requestedLeagueId: input.requestedLeagueId,
    tipSeason: tip.season,
    managers,
    franchises,
    currentManagerIds,
    formerManagerIds,
    vacantRosters,
    warnings: [...new Set(warnings)],
  };
}

function ensureManager(map: Map<ManagerId, { snapshots: ManagerSeasonSnapshot[]; primary: Set<string>; coOwner: Set<string> }>, managerId: ManagerId) {
  if (!map.has(managerId)) {
    map.set(managerId, { snapshots: [], primary: new Set(), coOwner: new Set() });
  }
}

function teamNameFromRoster(roster: SeasonRoster): string | null {
  const meta = roster.settings;
  // Prefer nothing invented — roster settings rarely hold team name.
  void meta;
  return null;
}

function scoreFranchiseConfidence(
  linkedSeasons: number,
  chainLength: number,
): ResolvedFranchise["confidence"] {
  if (linkedSeasons <= 1) return "low";
  if (linkedSeasons === chainLength) return "high";
  if (linkedSeasons >= Math.ceil(chainLength * 0.6)) return "medium";
  return "low";
}

function detectOwnerChanges(
  seasons: Array<{ season: string; managerId: ManagerId | null }>,
): FranchiseOwnerChange[] {
  const ordered = [...seasons].sort((a, b) => a.season.localeCompare(b.season));
  const changes: FranchiseOwnerChange[] = [];
  for (let i = 1; i < ordered.length; i += 1) {
    const prev = ordered[i - 1]!;
    const next = ordered[i]!;
    if (prev.managerId !== next.managerId) {
      changes.push({
        fromSeason: prev.season,
        toSeason: next.season,
        fromManagerId: prev.managerId,
        toManagerId: next.managerId,
      });
    }
  }
  return changes;
}

export function toMembershipDto(
  resolution: LeagueMembershipResolution,
): import("../../shared/api/membership").LeagueMembershipResolutionDto {
  return {
    leagueHistoryId: resolution.leagueHistoryId,
    requestedLeagueId: resolution.requestedLeagueId,
    tipSeason: resolution.tipSeason,
    managers: resolution.managers.map((manager) => ({
      managerId: manager.managerId,
      currentUsername: manager.currentUsername,
      currentDisplayName: manager.currentDisplayName,
      currentAvatar: manager.currentAvatar,
      membershipStatus: manager.membershipStatus,
      seasons: manager.seasons,
      primarySeasons: manager.primarySeasons,
      coOwnerSeasons: manager.coOwnerSeasons,
    })),
    franchises: resolution.franchises.map((franchise) => ({
      franchiseId: franchise.franchiseId,
      rosterSlotId: franchise.seasons[0]?.rosterSlotId ?? -1,
      continuityMethod: franchise.continuityMethod,
      confidence: franchise.confidence,
      seasons: franchise.seasons,
      ownerChanges: franchise.ownerChanges,
    })),
    currentManagerIds: resolution.currentManagerIds,
    formerManagerIds: resolution.formerManagerIds,
    vacantRosters: resolution.vacantRosters.map((vacant) => ({
      season: vacant.season,
      leagueSeasonId: vacant.leagueSeasonId,
      rosterSlotId: vacant.rosterSlotId,
      franchiseId: vacant.franchiseId,
    })),
    warnings: resolution.warnings,
  };
}
