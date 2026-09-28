import { createContext, useContext, type Dispatch, type SetStateAction } from "react";

export type LeagueChrome = {
  leagueId: string;
  name: string;
  leagueType: string | null;
  totalRosters: number | null;
  avatarUrl: string | null;
  /** Earliest season year already loaded for this league. Null until that data arrives. */
  firstSeason: string | null;
};

export type LeagueChromePhase = "idle" | "loading" | "error" | "ready";

type LeagueChromeContextValue = {
  league: LeagueChrome | null;
  setLeague: Dispatch<SetStateAction<LeagueChrome | null>>;
  phase: LeagueChromePhase;
  setPhase: (phase: LeagueChromePhase) => void;
};

export const LeagueChromeContext = createContext<LeagueChromeContextValue | null>(null);

export function useLeagueChrome(): LeagueChrome | null {
  return useContext(LeagueChromeContext)?.league ?? null;
}

const noopSetLeague: Dispatch<SetStateAction<LeagueChrome | null>> = () => undefined;

export function useSetLeagueChrome(): Dispatch<SetStateAction<LeagueChrome | null>> {
  return useContext(LeagueChromeContext)?.setLeague ?? noopSetLeague;
}

export function useLeagueChromePhase(): LeagueChromePhase {
  return useContext(LeagueChromeContext)?.phase ?? "idle";
}

const noopSetPhase = (_phase: LeagueChromePhase) => {
  void _phase;
};

export function useSetLeagueChromePhase(): (phase: LeagueChromePhase) => void {
  return useContext(LeagueChromeContext)?.setPhase ?? noopSetPhase;
}
