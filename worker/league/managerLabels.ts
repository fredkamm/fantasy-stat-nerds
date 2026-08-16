import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { SeasonManagerRef } from "../../shared/api/seasons";

export type LabelFn = (managerId: string | null | undefined) => {
  displayName: string | null;
  username: string | null;
};

export function labelFactory(membership: LeagueMembershipResolutionDto | null): LabelFn {
  return (managerId) => {
    if (!managerId) return { displayName: null, username: null };
    const manager = membership?.managers.find((m) => m.managerId === managerId);
    return {
      displayName: manager?.currentDisplayName ?? null,
      username: manager?.currentUsername ?? null,
    };
  };
}

export function seasonManagerRef(
  managerId: string | null | undefined,
  labelFor: LabelFn,
  extras?: Partial<SeasonManagerRef>,
): SeasonManagerRef {
  const labels = labelFor(managerId);
  return {
    managerId: managerId ?? null,
    displayName: labels.displayName,
    username: labels.username,
    rosterSlotId: extras?.rosterSlotId ?? null,
    franchiseId: extras?.franchiseId ?? null,
    teamName: extras?.teamName ?? null,
  };
}

export function teamNameFor(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  leagueSeasonId: string | null,
): string | null {
  if (!managerId || !membership || !leagueSeasonId) return null;
  const manager = membership.managers.find((m) => m.managerId === managerId);
  const snap = manager?.seasons.find((s) => s.leagueSeasonId === leagueSeasonId);
  return snap?.teamName ?? null;
}
