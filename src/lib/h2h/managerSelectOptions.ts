import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { pinFocusManager } from "../discovery/focusUser";
import { managerLabel } from "../format/managerLabel";

/** Current owners first (focus user pinned), then alumni — matches leaguemates. */
export function managerSelectOptions(
  managers: DirectoryManagerCard[],
  focusUserId: string | null,
): Array<{ value: string; label: string; group: string }> {
  const current = pinFocusManager(
    managers.filter((manager) => manager.membershipStatus !== "former"),
    focusUserId,
  );
  const former = pinFocusManager(
    managers.filter((manager) => manager.membershipStatus === "former"),
    focusUserId,
  );
  return [...current, ...former].map((manager) => ({
    value: manager.managerId,
    label: managerLabel(manager),
    group: manager.membershipStatus === "former" ? "Alumni" : "Current",
  }));
}
