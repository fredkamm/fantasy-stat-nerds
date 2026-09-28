import { useMemo, useState, type ReactNode } from "react";
import { LeagueChromeContext, type LeagueChrome } from "./leagueChrome";

export function LeagueChromeProvider({
  children,
  initial = null,
}: {
  children: ReactNode;
  initial?: LeagueChrome | null;
}) {
  const [league, setLeague] = useState<LeagueChrome | null>(initial);
  const value = useMemo(() => ({ league, setLeague }), [league]);
  return (
    <LeagueChromeContext.Provider value={value}>{children}</LeagueChromeContext.Provider>
  );
}
