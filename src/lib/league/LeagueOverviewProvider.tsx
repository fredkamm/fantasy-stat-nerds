import { useEffect, useState, type ReactNode } from "react";
import {
  fetchLeagueOverview,
  OverviewApiError,
  peekLeagueOverview,
} from "../api/overview";
import { isPageAbort, trackPageRequest } from "../pageLoad";
import {
  LeagueOverviewContext,
  type LeagueOverviewContextValue,
} from "./leagueOverviewContextObject";

function snapshot(leagueId: string): {
  leagueId: string;
  overview: LeagueOverviewContextValue["overview"];
  error: string | null;
  loading: boolean;
} {
  const overview = peekLeagueOverview(leagueId);
  return {
    leagueId,
    overview,
    error: null,
    loading: overview == null,
  };
}

export function LeagueOverviewProvider({
  leagueId,
  children,
}: {
  leagueId: string;
  children: ReactNode;
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState(() => snapshot(leagueId));

  if (data.leagueId !== leagueId) {
    setData(snapshot(leagueId));
    setReloadKey(0);
  }

  useEffect(() => {
    let cancelled = false;
    const force = reloadKey > 0;
    if (!leagueId) return;
    if (!force && peekLeagueOverview(leagueId)) return;
    const request = trackPageRequest();
    const signal = request.signal;

    async function load() {
      if (!force) {
        setData({
          leagueId,
          overview: null,
          error: null,
          loading: true,
        });
      }
      try {
        const result = await fetchLeagueOverview(leagueId, { force, signal });
        if (cancelled || signal.aborted) return;
        setData({
          leagueId,
          overview: result,
          error: null,
          loading: false,
        });
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setData((current) => ({
          ...current,
          leagueId,
          error:
            err instanceof OverviewApiError
              ? err.message
              : "Could not assemble league overview.",
          overview: force ? current.overview : null,
          loading: false,
        }));
      } finally {
        request.finish();
      }
    }

    void load();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [leagueId, reloadKey]);

  const value: LeagueOverviewContextValue = {
    overview: data.overview,
    error: data.error,
    loading: data.loading,
    reload: () => setReloadKey((value) => value + 1),
  };

  return (
    <LeagueOverviewContext.Provider value={value}>
      {children}
    </LeagueOverviewContext.Provider>
  );
}
