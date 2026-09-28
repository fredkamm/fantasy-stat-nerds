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

  const refresh = useCallback(() => {
    if (authStatus !== "signedIn" || !sleeperId) {
      return Promise.resolve().then(() => {
        setLeagues([]);
        setNotes([]);
        setError(null);
        setStatus("idle");
      });
    }
    return Promise.resolve()
      .then(() => {
        setStatus("loading");
        setError(null);
        return fetchMyLeagues();
      })
      .then((result) => {
        setLeagues(result.leagues);
        setNotes(result.notes);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        setLeagues([]);
        setNotes([]);
        setError(err instanceof ApiError ? err.message : "Couldn't load your leagues.");
        setStatus("error");
      });
  }, [authStatus, sleeperId]);

  const clear = useCallback(() => {
    setLeagues([]);
    setNotes([]);
    setError(null);
    setStatus("idle");
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const linked = authStatus === "signedIn" && sleeperId !== null;
  const value = useMemo(
    () => ({
      status: linked ? status : "idle",
      leagues: linked ? leagues : [],
      notes: linked ? notes : [],
      error: linked ? error : null,
      refresh,
      clear,
    }),
    [linked, status, leagues, notes, error, refresh, clear],
  );

  return <MyLeaguesContext.Provider value={value}>{children}</MyLeaguesContext.Provider>;
}
