import type { PublicApiError } from "../../shared/api/discovery";
import { buildManagerProfile, ManagerNotInLeagueError } from "../league/managerProfile";
import { cachedSleeperJson, requireSleeperId } from "./leagueHandler";
import { json } from "./jsonResponse";

export async function handleManagerProfile(
  request: Request,
  leagueIdRaw: string,
  managerIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;
  const manager = requireSleeperId(
    managerIdRaw,
    "A valid Sleeper manager (user) id is required.",
  );
  if ("response" in manager) return manager.response;

  return cachedSleeperJson(
    request,
    (client) => buildManagerProfile(client, league.id, manager.id),
    (error) => {
      if (!(error instanceof ManagerNotInLeagueError)) return undefined;
      return json(
        { error: "not_found", message: error.message } satisfies PublicApiError,
        404,
      );
    },
  );
}
