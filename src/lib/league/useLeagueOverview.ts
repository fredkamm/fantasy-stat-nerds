import { useContext } from "react";
import {
  LeagueOverviewContext,
  type LeagueOverviewContextValue,
} from "./leagueOverviewContextObject";

export function useLeagueOverview(): LeagueOverviewContextValue {
  const value = useContext(LeagueOverviewContext);
  if (!value) {
    throw new Error("useLeagueOverview must be used within LeagueOverviewProvider");
  }
  return value;
}
