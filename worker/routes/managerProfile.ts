import type { PublicApiError } from "../../shared/api/discovery";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import {
  buildManagerProfile,
  ManagerNotInLeagueError,
} from "../league/managerProfile";

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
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

export async function handleManagerProfile(
  leagueIdRaw: string,
  managerIdRaw: string,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const managerId = managerIdRaw.trim();
  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      {
        error: "invalid_input",
        message: "A valid Sleeper league id is required.",
      } satisfies PublicApiError,
      400,
    );
  }
  if (!managerId || !/^\d{5,}$/.test(managerId)) {
    return json(
      {
        error: "invalid_input",
        message: "A valid Sleeper manager (user) id is required.",
      } satisfies PublicApiError,
      400,
    );
  }

  try {
    const client = new SleeperClient();
    const result = await buildManagerProfile(client, leagueId, managerId);
    return json(result);
  } catch (error) {
    if (error instanceof ManagerNotInLeagueError) {
      return json(
        {
          error: "not_found",
          message: error.message,
        } satisfies PublicApiError,
        404,
      );
    }
    return sleeperErrorResponse(error);
  }
}
