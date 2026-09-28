import { useContext } from "react";
import { MyLeaguesContext, type MyLeaguesContextValue } from "./myLeaguesContextObject";

export function useMyLeagues(): MyLeaguesContextValue {
  const value = useContext(MyLeaguesContext);
  if (!value) throw new Error("useMyLeagues must be used inside MyLeaguesProvider");
  return value;
}
