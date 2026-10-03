import type { SessionUser } from "../auth/access";
import { buildCurrentPortfolio } from "../portfolio/service";
import { json } from "./jsonResponse";
import { requireSleeperId, uncachedSleeperJson } from "./leagueHandler";

export async function handleUserPortfolio(
  userIdRaw: string,
  session: SessionUser,
): Promise<Response> {
  const user = requireSleeperId(userIdRaw, "A valid Sleeper user id is required.");
  if ("response" in user) return user.response;

  if (session.sleeperLink?.userId !== user.id) {
    return json(
      { error: "forbidden", message: "You can only open your own portfolio." },
      403,
    );
  }

  return uncachedSleeperJson((client) => buildCurrentPortfolio(client, user.id));
}
