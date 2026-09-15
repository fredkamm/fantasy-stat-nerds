import { createContext } from "react";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";

export type LeagueOverviewContextValue = {
  overview: LeagueOverviewResponse | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
};

export const LeagueOverviewContext = createContext<LeagueOverviewContextValue | null>(
  null,
);
