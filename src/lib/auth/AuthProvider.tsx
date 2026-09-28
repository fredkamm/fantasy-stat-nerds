import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MeResponse } from "../../../shared/api/account";
import { fetchMe, logout } from "../api/account";
import { AuthContext, type AuthStatus } from "./authContextObject";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [me, setMe] = useState<MeResponse | null>(null);

  const apply = useCallback((next: MeResponse | null) => {
    setMe(next);
    setStatus(next ? "signedIn" : "signedOut");
  }, []);

  const load = useCallback(() => {
    return fetchMe()
      .then((next) => {
        apply(next);
        return next;
      })
      .catch(() => {
        apply(null);
        return null;
      });
  }, [apply]);

  const clearLocal = useCallback(() => {
    apply(null);
  }, [apply]);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const value = useMemo(
    () => ({ status, me, refresh: load, signOut, clearLocal }),
    [status, me, load, signOut, clearLocal],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
