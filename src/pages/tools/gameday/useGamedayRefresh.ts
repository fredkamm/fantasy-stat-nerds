import { useEffect } from "react";

const REFRESH_MS = 60_000;

/**
 * Refetch while the tab is visible, from today's first kickoff until the slate is final.
 * A page opened before kickoff waits until that kickoff for the first refetch.
 */
export function useGamedayRefresh(
  enabled: boolean,
  firstKickoff: number | null,
  slateFinal: boolean,
  shownKey: string,
  refresh: () => void,
): void {
  useEffect(() => {
    if (!enabled || slateFinal || !shownKey) return;

    let interval = 0;
    let startTimer = 0;

    const clear = () => {
      window.clearInterval(interval);
      window.clearTimeout(startTimer);
      interval = 0;
      startTimer = 0;
    };

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      refresh();
    };

    const startInterval = () => {
      interval = window.setInterval(tick, REFRESH_MS);
    };

    const arm = (becameVisible: boolean) => {
      clear();
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (firstKickoff != null && now < firstKickoff) {
        startTimer = window.setTimeout(() => {
          tick();
          startInterval();
        }, firstKickoff - now);
        return;
      }
      if (becameVisible) tick();
      startInterval();
    };

    const onVisible = () => arm(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisible);
    arm(false);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clear();
    };
  }, [enabled, firstKickoff, refresh, shownKey, slateFinal]);
}
