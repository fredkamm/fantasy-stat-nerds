import { useMemo, useState, type ReactNode } from "react";
import {
  LeagueChromeContext,
  type LeagueChrome,
  type LeagueChromePhase,
} from "./leagueChrome";

export function LeagueChromeProvider({
  children,
  initial = null,
}: {
  children: ReactNode;
  initial?: LeagueChrome | null;
}) {
  const [league, setLeague] = useState<LeagueChrome | null>(initial);
  const [phase, setPhase] = useState<LeagueChromePhase>("idle");
  const value = useMemo(() => ({ league, setLeague, phase, setPhase }), [league, phase]);
  return (
    <LeagueChromeContext.Provider value={value}>{children}</LeagueChromeContext.Provider>
  );
}
