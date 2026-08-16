import { cn } from "../../lib/cn";

const segmentedTabChromeClassName =
  "gap-1 rounded-lg border border-(--border) bg-(--surface) p-1";

/** Shared track for segmented tab / nav controls (profile Tabs + league Nav). */
export const segmentedTabListClassName = `inline-flex ${segmentedTabChromeClassName}`;

/** Full-width stack of the same chrome — compact league nav menu. */
export const segmentedTabStackClassName = `flex w-full flex-col ${segmentedTabChromeClassName}`;

/** Full-width single-row track — compact league nav trigger. */
export const segmentedTabBarClassName = `flex w-full ${segmentedTabChromeClassName}`;

/** Shared trigger styles — keep Tabs and LeagueNav visually in sync. */
export function segmentedTabTriggerClassName(
  selected: boolean,
  related = false,
): string {
  return cn(
    "min-h-touch inline-flex shrink-0 items-center rounded-md px-5 text-sm font-semibold tracking-wide transition",
    selected
      ? "shadow-glow bg-(--accent) text-(--accent-contrast)"
      : related
        ? "ring-1 ring-inset ring-(--accent) text-(--accent)"
        : "text-(--text-secondary) hover:bg-(--surface-elevated) hover:text-(--text-primary)",
  );
}
