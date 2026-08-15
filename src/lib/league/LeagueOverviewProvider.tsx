import { useEffect, useState, type ReactNode } from "react";
import {
  fetchLeagueOverview,
  OverviewApiError,
  peekLeagueOverview,
} from "../api/overview";
import {
  LeagueOverviewContext,
  type LeagueOverviewContextValue,
} from "./leagueOverviewContextObject";

export function LeagueOverviewProvider({
  leagueId,
  children,
}: {
  leagueId: string;
  children: ReactNode;
}) {
  const [overview, setOverview] = useState<LeagueOverviewContextValue["overview"]>(
    () => peekLeagueOverview(leagueId),
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => peekLeagueOverview(leagueId) == null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const force = reloadKey > 0;
    const cached = force ? null : peekLeagueOverview(leagueId);

    if (cached) {
      setOverview(cached);
      setError(null);
      setLoading(false);
      return;
    }

    async function load() {
      if (!force) {
        setOverview(null);
        setLoading(true);
      }
      setError(null);
      try {
        const result = await fetchLeagueOverview(leagueId, { force });
        if (!cancelled) setOverview(result);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof OverviewApiError
            ? err.message
            : "Could not assemble league overview.",
        );
        if (!force) setOverview(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!leagueId) return;
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, reloadKey]);

  const value: LeagueOverviewContextValue = {
    overview,
    error,
    loading,
    reload: () => setReloadKey((value) => value + 1),
  };

  return (
    <LeagueOverviewContext.Provider value={value}>{children}</LeagueOverviewContext.Provider>
  );
}
