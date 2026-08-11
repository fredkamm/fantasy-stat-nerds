import { useEffect, useState, type ReactNode } from "react";
import { fetchLeagueOverview, OverviewApiError } from "../api/overview";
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
  const [overview, setOverview] = useState<LeagueOverviewContextValue["overview"]>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchLeagueOverview(leagueId, {
          force: reloadKey > 0,
        });
        if (!cancelled) setOverview(result);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof OverviewApiError
            ? err.message
            : "Could not assemble league overview.",
        );
        setOverview(null);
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
