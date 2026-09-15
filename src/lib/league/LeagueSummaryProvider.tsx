import type { ReactNode } from "react";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import { LeagueSummaryContext } from "./leagueSummaryContextObject";

export function LeagueSummaryProvider({
  value,
  children,
}: {
  value: LeagueSummaryResponse;
  children: ReactNode;
}) {
  return (
    <LeagueSummaryContext.Provider value={value}>
      {children}
    </LeagueSummaryContext.Provider>
  );
}
