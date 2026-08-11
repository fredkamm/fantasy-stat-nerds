import { useContext } from "react";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import { LeagueSummaryContext } from "./leagueSummaryContextObject";

export function useLeagueSummary(): LeagueSummaryResponse {
  const value = useContext(LeagueSummaryContext);
  if (!value) {
    throw new Error("useLeagueSummary must be used within LeagueSummaryProvider");
  }
  return value;
}
