import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { pinFocusManager } from "../discovery/focusUser";
import { managerLabel } from "../format/managerLabel";

/** Current owners first (pinned users at the top), then alumni — matches leaguemates. */
export function managerSelectOptions(
  managers: DirectoryManagerCard[],
  pinnedUserIds: readonly string[],
): Array<{ value: string; label: string; group: string }> {
  const current = pinFocusManager(
    managers.filter((manager) => manager.membershipStatus !== "former"),
    pinnedUserIds,
  );
  const former = pinFocusManager(
    managers.filter((manager) => manager.membershipStatus === "former"),
    pinnedUserIds,
  );
  return [...current, ...former].map((manager) => ({
    value: manager.managerId,
    label: managerLabel(manager),
    group: manager.membershipStatus === "former" ? "Alumni" : "Current",
  }));
}
