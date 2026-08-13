import { cn } from "../../lib/cn";

/** Shared track for segmented tab / nav controls (profile Tabs + league Nav). */
export const segmentedTabListClassName =
  "inline-flex gap-1 rounded-lg border border-(--border) bg-(--surface) p-1";

/** Shared trigger styles — keep Tabs and LeagueNav visually in sync. */
export function segmentedTabTriggerClassName(selected: boolean): string {
  return cn(
    "min-h-touch inline-flex shrink-0 items-center rounded-md px-5 text-sm font-semibold tracking-wide transition",
    selected
      ? "shadow-glow bg-(--accent) text-(--accent-contrast)"
      : "text-(--text-secondary) hover:bg-(--surface-elevated) hover:text-(--text-primary)",
  );
}
