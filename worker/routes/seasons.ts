import type { PublicApiError } from "../../shared/api/discovery";
import { SleeperClient, toPublicSleeperError } from "../sleeper";
import {
  buildMatchupDetail,
  buildSeasonDetail,
  buildSeasonsHub,
  MatchupNotFoundError,
  SeasonNotFoundError,
} from "../league/seasons";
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

export async function handleSeasonsHub(
  request: Request,
  leagueIdRaw: string,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }

  return withJsonCache(request, async () => {
    try {
      const client = new SleeperClient();
      return json(await buildSeasonsHub(client, leagueId), 200, true);
    } catch (error) {
      return sleeperErrorResponse(error);
    }
  });
}

export async function handleSeasonDetail(
  leagueIdRaw: string,
  seasonRaw: string,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const season = decodeURIComponent(seasonRaw).trim();
  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }
  if (!season) {
    return json({ error: "invalid_input", message: "Season is required." }, 400);
  }

  try {
    const client = new SleeperClient();
    return json(await buildSeasonDetail(client, leagueId, season));
  } catch (error) {
    if (error instanceof SeasonNotFoundError) {
      return json({ error: "not_found", message: error.message }, 404);
    }
    return sleeperErrorResponse(error);
  }
}

export async function handleMatchupDetail(
  leagueIdRaw: string,
  seasonRaw: string,
  weekRaw: string,
  matchupPairIdRaw: string,
): Promise<Response> {
  const leagueId = leagueIdRaw.trim();
  const season = decodeURIComponent(seasonRaw).trim();
  const week = Number(weekRaw);
  const matchupPairId = Number(matchupPairIdRaw);

  if (!leagueId || !/^\d{5,}$/.test(leagueId)) {
    return json(
      { error: "invalid_input", message: "A valid Sleeper league id is required." },
      400,
    );
  }
  if (!season || !Number.isInteger(week) || week < 1 || !Number.isInteger(matchupPairId)) {
    return json(
      {
        error: "invalid_input",
        message: "Season, week, and matchup pair id are required.",
      },
      400,
    );
  }

  try {
    const client = new SleeperClient();
    return json(await buildMatchupDetail(client, leagueId, season, week, matchupPairId));
  } catch (error) {
    if (error instanceof SeasonNotFoundError || error instanceof MatchupNotFoundError) {
      return json({ error: "not_found", message: error.message }, 404);
    }
    return sleeperErrorResponse(error);
  }
}
