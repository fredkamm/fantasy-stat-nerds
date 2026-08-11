import type { PublicApiError } from "../../shared/api/discovery";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import { buildCurrentPortfolio } from "../portfolio/service";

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

export async function handleUserPortfolio(userIdRaw: string): Promise<Response> {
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
    const result = await buildCurrentPortfolio(client, userId);
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}
