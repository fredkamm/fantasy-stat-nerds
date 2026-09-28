import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MeResponse } from "../../../shared/api/account";
import { fetchMe, logout } from "../api/account";
import { AuthContext, type AuthStatus } from "./authContextObject";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [me, setMe] = useState<MeResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchMe();
      setMe(next);
      setStatus(next ? "signedIn" : "signedOut");
      return next;
    } catch {
      setMe(null);
      setStatus("signedOut");
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setMe(null);
    setStatus("signedOut");
  }, []);

  useEffect(() => {
    let active = true;
    void fetchMe()
      .then((next) => {
        if (!active) return;
        setMe(next);
        setStatus(next ? "signedIn" : "signedOut");
      })
      .catch(() => {
        if (!active) return;
        setMe(null);
        setStatus("signedOut");
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ status, me, refresh, signOut }),
    [status, me, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
