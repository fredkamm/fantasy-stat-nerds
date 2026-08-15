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
  emptyLabel = "—",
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

/** Two-letter avatar fallback from a display name or username. */
export function initials(
  name: string | null | undefined,
  username?: string | null,
): string {
  const source = name || username || "?";
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
