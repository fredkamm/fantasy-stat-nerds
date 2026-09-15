import type { PublicApiError } from "../../shared/api/discovery";
import { validateSleeperUsername } from "../../shared/validation/username";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import {
  discoverByUserId,
  discoverByUsername,
  getLeagueSummary,
} from "../discovery/service";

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

export async function handleDiscoveryByUsername(usernameRaw: string): Promise<Response> {
  const validation = validateSleeperUsername(usernameRaw);
  if (!validation.ok) {
    return json(
      {
        error: "invalid_input",
        message: validation.message,
      } satisfies PublicApiError,
      400,
    );
  }

  try {
    const client = new SleeperClient();
    const result = await discoverByUsername(client, validation.username);
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}

export async function handleDiscoveryByUserId(userIdRaw: string): Promise<Response> {
  const userId = userIdRaw.trim();
  if (!userId || !/^\d{5,}$/.test(userId)) {
    return json(
      {
        error: "invalid_input",
        message: "A valid Sleeper user id is required.",
      } satisfies PublicApiError,
      400,
    );
  }

  try {
    const client = new SleeperClient();
    const result = await discoverByUserId(client, userId, { enrichParticipation: true });
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}

export async function handleLeagueSummary(leagueIdRaw: string): Promise<Response> {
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

  try {
    const client = new SleeperClient();
    const result = await getLeagueSummary(client, leagueId);
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}
