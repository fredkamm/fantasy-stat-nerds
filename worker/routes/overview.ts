import type { PublicApiError } from "../../shared/api/discovery";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import { buildLeagueOverview } from "../league/overview";
import { withJsonCache } from "../http/cachedJson";
import {
  isWorkerResourceLimitError,
  WORKER_RESOURCE_LIMIT_MESSAGE,
} from "../http/resourceLimit";

function json(data: unknown, status = 200, cacheable = false): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": cacheable ? "public, max-age=90" : "no-store",
    },
  });
}

function statusForPublicError(error: PublicApiError["error"]): number {
  switch (error) {
    case "not_found":
      return 404;
    case "rate_limit":
      return 429;
    case "validation":
      return 502;
    case "unavailable":
      return 503;
    case "invalid_input":
      return 400;
    default:
      return 502;
  }
}

function sleeperErrorResponse(error: unknown): Response {
  const publicError = toPublicSleeperError(error);
  return json(publicError, statusForPublicError(publicError.error));
}

export async function handleLeagueOverview(
  request: Request,
  leagueIdRaw: string,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      {
        error: "invalid_input",
        message: "A valid Sleeper league id is required.",
      } satisfies PublicApiError,
      400,
    );
  }

  return withJsonCache(request, async () => {
    try {
      const client = new SleeperClient();
      const result = await buildLeagueOverview(client, leagueId);
      return json(result, 200, true);
    } catch (error) {
      if (isWorkerResourceLimitError(error)) {
        return json(
          {
            error: "unavailable",
            message: WORKER_RESOURCE_LIMIT_MESSAGE,
          } satisfies PublicApiError,
          503,
        );
      }
      return sleeperErrorResponse(error);
    }
  });
}
