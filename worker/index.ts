import { readWorkerEnv } from "./env";
import { createHealthResponse } from "./routes/health";
import {
  handleDiscoveryByUserId,
  handleDiscoveryByUsername,
  handleLeagueSummary,
} from "./routes/discovery";
import { handleLeagueOverview } from "./routes/overview";
import { handleH2hBoard, handleH2hSeries } from "./routes/h2h";
import { handleManagerProfile } from "./routes/managerProfile";
import {
  handleMatchupDetail,
  handleSeasonDetail,
  handleSeasonsHub,
} from "./routes/seasons";
import { handlePlayoffImplications } from "./routes/playoffImplications";
import { handleDraftsHub } from "./routes/draft";
import { handleUserPortfolio } from "./routes/portfolio";
import { enforceApiRateLimits } from "./http/rateLimit";
import { safeInternalErrorResponse, withSecurityHeaders } from "./http/securityHeaders";

export default {
  async fetch(request, env): Promise<Response> {
    try {
      return withSecurityHeaders(await handleRequest(request, env), {
        api: new URL(request.url).pathname.startsWith("/api/"),
      });
    } catch {
      return safeInternalErrorResponse();
    }
  },
} satisfies ExportedHandler<Env>;

function methodNotAllowedUnlessGet(request: Request): Response | null {
  if (request.method !== "GET") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  return null;
}

async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  const limited = await enforceApiRateLimits(request, env, url);
  if (limited) return limited;

  if (url.pathname === "/api/health") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const { appName } = readWorkerEnv(env);
    const body = createHealthResponse(appName);

    return Response.json(body, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }

  const discoveryByUsername = url.pathname.match(
    /^\/api\/discovery\/by-username\/([^/]+)$/,
  );
  if (discoveryByUsername) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleDiscoveryByUsername(decodeURIComponent(discoveryByUsername[1] ?? ""))
    );
  }

  const discoveryByUserId = url.pathname.match(/^\/api\/discovery\/by-user-id\/([^/]+)$/);
  if (discoveryByUserId) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleDiscoveryByUserId(decodeURIComponent(discoveryByUserId[1] ?? ""))
    );
  }

  const userPortfolio = url.pathname.match(/^\/api\/users\/([^/]+)\/portfolio$/);
  if (userPortfolio) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleUserPortfolio(request, decodeURIComponent(userPortfolio[1] ?? ""))
    );
  }

  const leagueOverview = url.pathname.match(/^\/api\/leagues\/([^/]+)\/overview$/);
  if (leagueOverview) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleLeagueOverview(request, decodeURIComponent(leagueOverview[1] ?? ""))
    );
  }

  const h2hBoard = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h\/board$/);
  if (h2hBoard) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleH2hBoard(request, decodeURIComponent(h2hBoard[1] ?? ""), url.searchParams)
    );
  }

  const h2hSeries = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h$/);
  if (h2hSeries) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleH2hSeries(decodeURIComponent(h2hSeries[1] ?? ""), url.searchParams)
    );
  }

  const matchupDetail = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)\/matchups\/([^/]+)\/([^/]+)$/,
  );
  if (matchupDetail) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleMatchupDetail(
        decodeURIComponent(matchupDetail[1] ?? ""),
        decodeURIComponent(matchupDetail[2] ?? ""),
        decodeURIComponent(matchupDetail[3] ?? ""),
        decodeURIComponent(matchupDetail[4] ?? ""),
      )
    );
  }

  const playoffImplications = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)\/playoff-implications$/,
  );
  if (playoffImplications) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handlePlayoffImplications(
        request,
        decodeURIComponent(playoffImplications[1] ?? ""),
        decodeURIComponent(playoffImplications[2] ?? ""),
      )
    );
  }

  const seasonDetail = url.pathname.match(/^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)$/);
  if (seasonDetail) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleSeasonDetail(
        decodeURIComponent(seasonDetail[1] ?? ""),
        decodeURIComponent(seasonDetail[2] ?? ""),
      )
    );
  }

  const seasonsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/seasons$/);
  if (seasonsHub) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleSeasonsHub(request, decodeURIComponent(seasonsHub[1] ?? ""))
    );
  }

  const draftsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/drafts$/);
  if (draftsHub) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleDraftsHub(request, decodeURIComponent(draftsHub[1] ?? ""))
    );
  }

  const managerProfile = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/managers\/([^/]+)$/,
  );
  if (managerProfile) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleManagerProfile(
        request,
        decodeURIComponent(managerProfile[1] ?? ""),
        decodeURIComponent(managerProfile[2] ?? ""),
      )
    );
  }

  const leagueSummary = url.pathname.match(/^\/api\/leagues\/([^/]+)$/);
  if (leagueSummary) {
    return (
      methodNotAllowedUnlessGet(request) ??
      handleLeagueSummary(decodeURIComponent(leagueSummary[1] ?? ""))
    );
  }

  if (url.pathname.startsWith("/api/")) {
    return Response.json({ error: "Not Found", path: url.pathname }, { status: 404 });
  }

  return new Response(null, { status: 404 });
}
