import { buildCurrentPortfolio } from "../portfolio/service";
import { cachedSleeperJson, requireSleeperId } from "./leagueHandler";

export async function handleUserPortfolio(
  request: Request,
  userIdRaw: string,
): Promise<Response> {
  const user = requireSleeperId(userIdRaw, "A valid Sleeper user id is required.");
  if ("response" in user) return user.response;

  return cachedSleeperJson(request, (client) => buildCurrentPortfolio(client, user.id));
}
