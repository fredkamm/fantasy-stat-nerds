import { buildPlayoffImplications } from "../league/playoffImplications";
import { SeasonNotFoundError } from "../league/seasons";
import { cachedSleeperJson, requireLeagueSeason } from "./leagueHandler";
import { json } from "./jsonResponse";

export async function handlePlayoffImplications(
  request: Request,
  leagueIdRaw: string,
  seasonRaw: string,
): Promise<Response> {
  const parsed = requireLeagueSeason(leagueIdRaw, seasonRaw);
  if ("response" in parsed) return parsed.response;

  return cachedSleeperJson(
    request,
    (client) => buildPlayoffImplications(client, parsed.leagueId, parsed.season),
    (error) => {
      if (!(error instanceof SeasonNotFoundError)) return undefined;
      return json({ error: "not_found", message: error.message }, 404);
    },
  );
}
