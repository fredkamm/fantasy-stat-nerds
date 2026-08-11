import type { PublicApiError } from "../../shared/api/discovery";
import { assembleLeagueHistory, parseHistoryGroups } from "../history";
import { SleeperClient, toPublicSleeperError } from "../sleeper";

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function statusForPublicError(error: string): number {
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

export async function handleLeagueHistory(
  leagueIdRaw: string,
  searchParams: URLSearchParams,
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

  const groups = parseHistoryGroups(searchParams.get("groups"));
  const tipOnly = searchParams.get("heavyOnTipOnly") !== "0";

  try {
    const client = new SleeperClient();
    const result = await assembleLeagueHistory(client, leagueId, {
      groups,
      heavyGroupsOnTipOnly: tipOnly,
    });
    return json(result);
  } catch (error) {
    const publicError = toPublicSleeperError(error);
    return json(publicError, statusForPublicError(publicError.error));
  }
}
