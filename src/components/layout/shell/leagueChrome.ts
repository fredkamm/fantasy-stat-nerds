import { createContext, useContext } from "react";

export type LeagueChrome = {
  leagueId: string;
  name: string;
  leagueType: string | null;
  totalRosters: number | null;
};

type LeagueChromeContextValue = {
  league: LeagueChrome | null;
  setLeague: (league: LeagueChrome | null) => void;
};

export const LeagueChromeContext = createContext<LeagueChromeContextValue | null>(null);

export function useLeagueChrome(): LeagueChrome | null {
  return useContext(LeagueChromeContext)?.league ?? null;
}

const noopSetLeague = (_league: LeagueChrome | null) => {
  void _league;
};

export function useSetLeagueChrome(): (league: LeagueChrome | null) => void {
  return useContext(LeagueChromeContext)?.setLeague ?? noopSetLeague;
}
