import { createContext } from "react";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";

export type MyLeaguesStatus = "idle" | "loading" | "ready" | "error";

export type MyLeaguesContextValue = {
  status: MyLeaguesStatus;
  leagues: DiscoveryLeagueCard[];
  notes: string[];
  error: string | null;
  refresh: () => Promise<void>;
  clear: () => void;
};

export const MyLeaguesContext = createContext<MyLeaguesContextValue | null>(null);
