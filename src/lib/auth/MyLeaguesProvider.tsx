import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { fetchMyLeagues } from "../api/account";
import { ApiError } from "../api/parseApiJson";
import { useAuth } from "./useAuth";
import { MyLeaguesContext, type MyLeaguesStatus } from "./myLeaguesContextObject";

export function MyLeaguesProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, me } = useAuth();
  const sleeperId = me?.sleeper?.userId ?? null;
  const [status, setStatus] = useState<MyLeaguesStatus>("idle");
  const [leagues, setLeagues] = useState<DiscoveryLeagueCard[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!sleeperId) {
      setLeagues([]);
      setNotes([]);
      setError(null);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const result = await fetchMyLeagues();
      setLeagues(result.leagues);
      setNotes(result.notes);
      setStatus("ready");
    } catch (err) {
      setLeagues([]);
      setNotes([]);
      setError(err instanceof ApiError ? err.message : "Couldn't load your leagues.");
      setStatus("error");
    }
  }, [sleeperId]);

  useEffect(() => {
    if (authStatus !== "signedIn" || !sleeperId) return;
    let active = true;
    void fetchMyLeagues()
      .then((result) => {
        if (!active) return;
        setLeagues(result.leagues);
        setNotes(result.notes);
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLeagues([]);
        setNotes([]);
        setError(err instanceof ApiError ? err.message : "Couldn't load your leagues.");
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [authStatus, sleeperId]);

  const linked = authStatus === "signedIn" && sleeperId !== null;
  const value = useMemo(
    () => ({
      status: linked ? status : "idle",
      leagues: linked ? leagues : [],
      notes: linked ? notes : [],
      error: linked ? error : null,
      refresh,
    }),
    [linked, status, leagues, notes, error, refresh],
  );

  return <MyLeaguesContext.Provider value={value}>{children}</MyLeaguesContext.Provider>;
}
