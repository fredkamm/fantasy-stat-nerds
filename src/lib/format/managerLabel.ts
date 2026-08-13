/** Shared display label for manager refs across league pages. */
export function managerLabel(
  ref:
    | {
        displayName?: string | null;
        username?: string | null;
        managerId?: string | null;
        teamName?: string | null;
        rosterSlotId?: number | null;
      }
    | null
    | undefined,
  emptyLabel = "Unknown",
): string {
  if (!ref) return emptyLabel;
  return (
    ref.displayName ||
    ref.username ||
    ref.teamName ||
    (ref.rosterSlotId != null ? `Roster ${ref.rosterSlotId}` : null) ||
    ref.managerId ||
    emptyLabel
  );
}
