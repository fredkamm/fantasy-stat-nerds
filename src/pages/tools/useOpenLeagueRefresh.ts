import { useEffect, useRef, useState } from "react";
import { startPageRequest } from "../../lib/pageLoad";

const FOCUS_MS = 60_000;
const LIST_MS = 300_000;

type LeagueBody = {
  checkedAt: number;
  leagues: Array<{ leagueId: string }>;
};

export function useOpenLeagueRefresh<T extends LeagueBody>(
  fetchAll: () => Promise<T>,
  fetchOne: (leagueId: string) => Promise<T>,
  failure: string,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [leagueId, setLeagueId] = useState<string | null>(null);
  const freshAt = useRef<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;

    async function load(background: boolean) {
      const finish = background ? undefined : startPageRequest();
      if (!background) {
        setLoading(true);
        setError(null);
      }
      try {
        const result = await fetchAll();
        if (cancelled) return;
        setData((prev) => {
          if (!prev) return result;
          const leagues = result.leagues.map((league) => {
            const stamped = freshAt.current[league.leagueId] ?? 0;
            if (stamped <= result.checkedAt) return league;
            return prev.leagues.find((row) => row.leagueId === league.leagueId) ?? league;
          });
          return { ...result, leagues } as T;
        });
        if (background) setError(null);
      } catch (caught: unknown) {
        if (!cancelled && !background) {
          setData(null);
          setError(caught instanceof Error ? caught.message : failure);
        }
      } finally {
        finish?.();
        if (!cancelled && !background) setLoading(false);
      }
    }

    void load(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, LIST_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [attempt, failure, fetchAll]);

  useEffect(() => {
    if (!leagueId) return;
    const openLeagueId = leagueId;
    let cancelled = false;

    async function refresh() {
      if (document.visibilityState !== "visible") return;
      try {
        const result = await fetchOne(openLeagueId);
        if (cancelled) return;
        const next = result.leagues[0];
        if (!next) return;
        freshAt.current[next.leagueId] = result.checkedAt;
        setData((prev) => {
          if (!prev) return prev;
          let found = false;
          const leagues = prev.leagues.map((league) => {
            if (league.leagueId !== next.leagueId) return league;
            found = true;
            return next;
          });
          if (!found) return prev;
          return { ...prev, checkedAt: result.checkedAt, leagues } as T;
        });
      } catch {
        // Keep the league already on screen.
      }
    }

    void refresh();
    const timer = window.setInterval(() => void refresh(), FOCUS_MS);
    const onVisible = () => void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [leagueId, fetchOne]);

  return {
    data,
    error,
    loading,
    retry: () => setAttempt((value) => value + 1),
    onSelect: setLeagueId,
  };
}
