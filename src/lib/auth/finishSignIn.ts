import type { NavigateFunction } from "react-router";
import type { VerifyResponse } from "../../../shared/api/account";
import { takeReturnTo } from "./returnTo";

export async function finishSignIn(
  body: VerifyResponse,
  refresh: () => Promise<unknown>,
  navigate: NavigateFunction,
): Promise<void> {
  await refresh();
  const next = body.next === "/my-leagues" ? (takeReturnTo() ?? body.next) : body.next;
  navigate(next, { replace: true });
}
