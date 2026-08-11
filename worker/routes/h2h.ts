import type { PublicApiError } from "../../shared/api/discovery";
import type { H2hBoardSort } from "../../shared/api/h2h";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import {
  buildH2hBoard,
  buildH2hCompare,
  buildH2hSeries,
  H2hManagerMissingError,
} from "../league/h2h";
import { withJsonCache } from "../http/cachedJson";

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

function isManagerId(value: string): boolean {
  return /^\d{5,}$/.test(value);
}

const BOARD_SORTS = new Set<H2hBoardSort>([
  "strongest_rivalry",
  "closest_record",
  "most_meetings",
  "most_playoff_meetings",
  "largest_advantage",
]);

export async function handleH2hSeries(
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const managerA = (searchParams.get("managerA") ?? "").trim();
  const managerB = (searchParams.get("managerB") ?? "").trim();

  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }
  if (!isManagerId(managerA) || !isManagerId(managerB)) {
    return json(
      {
        error: "invalid_input",
        message: "Query params managerA and managerB must be valid Sleeper user ids.",
      },
      400,
    );
  }

  try {
    const client = new SleeperClient();
    const result = await buildH2hSeries(client, leagueId, managerA, managerB);
    return json(result);
  } catch (error) {
    if (error instanceof H2hManagerMissingError) {
      return json({ error: "not_found", message: error.message }, 404);
    }
    return sleeperErrorResponse(error);
  }
}

export async function handleH2hBoard(
  request: Request,
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const managerId = (searchParams.get("managerId") ?? "").trim();
  const sortRaw = (searchParams.get("sort") ?? "strongest_rivalry").trim();
  const sort = BOARD_SORTS.has(sortRaw as H2hBoardSort)
    ? (sortRaw as H2hBoardSort)
    : "strongest_rivalry";

  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }
  if (!isManagerId(managerId)) {
    return json(
      { error: "invalid_input", message: "Query param managerId must be a valid Sleeper user id." },
      400,
    );
  }

  return withJsonCache(request, async () => {
    try {
      const client = new SleeperClient();
      const result = await buildH2hBoard(client, leagueId, managerId, sort);
      return json(result, 200, true);
    } catch (error) {
      if (error instanceof H2hManagerMissingError) {
        return json({ error: "not_found", message: error.message }, 404);
      }
      return sleeperErrorResponse(error);
    }
  });
}

export async function handleH2hCompare(
  leagueIdRaw: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const managers = (searchParams.get("managers") ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }
  if (managers.length < 2 || managers.some((id) => !isManagerId(id))) {
    return json(
      {
        error: "invalid_input",
        message: "Query param managers must be a comma-separated list of at least two user ids.",
      },
      400,
    );
  }

  try {
    const client = new SleeperClient();
    const result = await buildH2hCompare(client, leagueId, managers);
    return json(result);
  } catch (error) {
    if (error instanceof H2hManagerMissingError) {
      return json({ error: "not_found", message: error.message }, 404);
    }
    return sleeperErrorResponse(error);
  }
}
