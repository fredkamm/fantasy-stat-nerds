import { useContext, useMemo } from "react";
import { AuthContext } from "../auth/authContextObject";
import { readFocusUserId } from "./focusUser";

/** Searched user first, then the signed-in Sleeper user. Nulls are dropped. */
export function usePinnedUserIds(): string[] {
  const auth = useContext(AuthContext);
  const searchedUserId = readFocusUserId();
  const signedInUserId =
    auth?.status === "signedIn" ? (auth.me?.sleeper?.userId ?? null) : null;

  return useMemo(
    () => [searchedUserId, signedInUserId].filter((id): id is string => id != null),
    [searchedUserId, signedInUserId],
  );
}
