import { createContext } from "react";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";

export const LeagueSummaryContext = createContext<LeagueSummaryResponse | null>(null);
