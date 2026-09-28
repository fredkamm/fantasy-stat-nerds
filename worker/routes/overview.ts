import type { PublicApiError } from "../../shared/api/discovery";
import { buildLeagueOverview } from "../league/overview";
import {
  isWorkerResourceLimitError,
  WORKER_RESOURCE_LIMIT_MESSAGE,
} from "../http/resourceLimit";
import { cachedSleeperJson, requireSleeperId } from "./leagueHandler";
import { json } from "./jsonResponse";

export async function handleLeagueOverview(
  request: Request,
  leagueIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;

  return cachedSleeperJson(
    request,
    (client) => buildLeagueOverview(client, league.id),
    (error) => {
      if (!isWorkerResourceLimitError(error)) return undefined;
      return json(
        {
          error: "unavailable",
          message: WORKER_RESOURCE_LIMIT_MESSAGE,
        } satisfies PublicApiError,
        503,
      );
    },
  );
}
