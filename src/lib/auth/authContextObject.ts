import { createContext } from "react";
import type { MeResponse } from "../../../shared/api/account";

export type AuthStatus = "loading" | "signedOut" | "signedIn";

export type AuthContextValue = {
  status: AuthStatus;
  me: MeResponse | null;
  refresh: () => Promise<MeResponse | null>;
  signOut: () => Promise<void>;
  clearLocal: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
