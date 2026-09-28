import {
  buildSeasonDetail,
  buildSeasonsHub,
  SeasonNotFoundError,
} from "../league/seasons";
import {
  cachedSleeperJson,
  requireLeagueSeason,
  requireSleeperId,
  uncachedSleeperJson,
} from "./leagueHandler";
import { json } from "./jsonResponse";

export async function handleSeasonsHub(
  request: Request,
  leagueIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;

  return cachedSleeperJson(request, (client) => buildSeasonsHub(client, league.id));
}

export async function handleSeasonDetail(
  leagueIdRaw: string,
  seasonRaw: string,
): Promise<Response> {
  const parsed = requireLeagueSeason(leagueIdRaw, seasonRaw);
  if ("response" in parsed) return parsed.response;

  return uncachedSleeperJson(
    (client) => buildSeasonDetail(client, parsed.leagueId, parsed.season),
    (error) => {
      if (!(error instanceof SeasonNotFoundError)) return undefined;
      return json({ error: "not_found", message: error.message }, 404);
    },
  );
}
