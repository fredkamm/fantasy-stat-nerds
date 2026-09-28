import { buildDraftsHub } from "../league/draft";
import { cachedSleeperJson, requireSleeperId } from "./leagueHandler";

export async function handleDraftsHub(
  request: Request,
  leagueIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;

  return cachedSleeperJson(request, (client) => buildDraftsHub(client, league.id));
}
