import { readWorkerEnv } from "./env";
import { createHealthResponse } from "./routes/health";
import {
  handleDiscoveryByUserId,
  handleDiscoveryByUsername,
  handleLeagueSummary,
} from "./routes/discovery";
import { handleLeagueOverview } from "./routes/overview";
import { handleH2hBoard, handleH2hPreview, handleH2hSeries } from "./routes/h2h";
import { handleManagerPreview, handleManagerProfile } from "./routes/managerProfile";
import { handleSeasonDetail, handleSeasonsHub } from "./routes/seasons";
import { handlePlayoffImplications } from "./routes/playoffImplications";
import { handleDraftsHub } from "./routes/draft";
import { handleUserPortfolio } from "./routes/portfolio";
import { routeAccountApi } from "./routes/accountRouter";
import { routeBillingApi } from "./routes/billingRouter";
import { withPro, withSession } from "./auth/access";
import { handleLineup } from "./routes/lineup";
import { handleInjuries } from "./routes/injuries";
import { handleWaivers } from "./routes/waivers";
import { handleGameday } from "./routes/gameday";
import { handlePlayoffMachine } from "./routes/playoffMachine";
import { methodNotAllowed } from "./routes/jsonResponse";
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

async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  const limited = await enforceApiRateLimits(request, env, url);
  if (limited) return limited;

  const account = await routeAccountApi(request, env, url);
  if (account) return account;

  const billing = await routeBillingApi(request, env, url);
  if (billing) return billing;

  if (url.pathname === "/api/tools/lineup") {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withPro(request, env, (session) => handleLineup(session, request));
  }

  if (url.pathname === "/api/tools/injuries") {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withPro(request, env, (session) => handleInjuries(session, request));
  }

  if (url.pathname === "/api/tools/waivers") {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withPro(request, env, (session) => handleWaivers(session, request));
  }

  if (url.pathname === "/api/tools/gameday") {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withPro(request, env, (session) => handleGameday(session, request));
  }

  if (url.pathname === "/api/tools/playoff-machine") {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withPro(request, env, (session) => handlePlayoffMachine(session, request));
  }

  if (url.pathname === "/api/health") {
    const method = methodNotAllowed(request, "GET", "HEAD");
    if (method) return method;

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
      methodNotAllowed(request, "GET") ??
      handleDiscoveryByUsername(decodeURIComponent(discoveryByUsername[1] ?? ""))
    );
  }

  const discoveryByUserId = url.pathname.match(/^\/api\/discovery\/by-user-id\/([^/]+)$/);
  if (discoveryByUserId) {
    return (
      methodNotAllowed(request, "GET") ??
      handleDiscoveryByUserId(decodeURIComponent(discoveryByUserId[1] ?? ""))
    );
  }

  const userPortfolio = url.pathname.match(/^\/api\/users\/([^/]+)\/portfolio$/);
  if (userPortfolio) {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withSession(request, env, (session) =>
      handleUserPortfolio(decodeURIComponent(userPortfolio[1] ?? ""), session),
    );
  }

  const leagueOverview = url.pathname.match(/^\/api\/leagues\/([^/]+)\/overview$/);
  if (leagueOverview) {
    return (
      methodNotAllowed(request, "GET") ??
      handleLeagueOverview(request, decodeURIComponent(leagueOverview[1] ?? ""))
    );
  }

  const h2hPreview = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h\/preview$/);
  if (h2hPreview) {
    return (
      methodNotAllowed(request, "GET") ??
      handleH2hPreview(request, decodeURIComponent(h2hPreview[1] ?? ""), url.searchParams)
    );
  }

  const h2hBoard = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h\/board$/);
  if (h2hBoard) {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withSession(request, env, () =>
      handleH2hBoard(request, decodeURIComponent(h2hBoard[1] ?? ""), url.searchParams),
    );
  }

  const h2hSeries = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h$/);
  if (h2hSeries) {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withSession(request, env, () =>
      handleH2hSeries(decodeURIComponent(h2hSeries[1] ?? ""), url.searchParams),
    );
  }

  const playoffImplications = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)\/playoff-implications$/,
  );
  if (playoffImplications) {
    return (
      methodNotAllowed(request, "GET") ??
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
      methodNotAllowed(request, "GET") ??
      handleSeasonDetail(
        decodeURIComponent(seasonDetail[1] ?? ""),
        decodeURIComponent(seasonDetail[2] ?? ""),
      )
    );
  }

  const seasonsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/seasons$/);
  if (seasonsHub) {
    return (
      methodNotAllowed(request, "GET") ??
      handleSeasonsHub(request, decodeURIComponent(seasonsHub[1] ?? ""))
    );
  }

  const draftsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/drafts$/);
  if (draftsHub) {
    return (
      methodNotAllowed(request, "GET") ??
      handleDraftsHub(request, decodeURIComponent(draftsHub[1] ?? ""))
    );
  }

  const managerPreview = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/managers\/([^/]+)\/preview$/,
  );
  if (managerPreview) {
    return (
      methodNotAllowed(request, "GET") ??
      handleManagerPreview(
        request,
        decodeURIComponent(managerPreview[1] ?? ""),
        decodeURIComponent(managerPreview[2] ?? ""),
      )
    );
  }

  const managerProfile = url.pathname.match(
    /^\/api\/leagues\/([^/]+)\/managers\/([^/]+)$/,
  );
  if (managerProfile) {
    const method = methodNotAllowed(request, "GET");
    if (method) return method;
    return withSession(request, env, () =>
      handleManagerProfile(
        request,
        decodeURIComponent(managerProfile[1] ?? ""),
        decodeURIComponent(managerProfile[2] ?? ""),
      ),
    );
  }

  const leagueSummary = url.pathname.match(/^\/api\/leagues\/([^/]+)$/);
  if (leagueSummary) {
    return (
      methodNotAllowed(request, "GET") ??
      handleLeagueSummary(decodeURIComponent(leagueSummary[1] ?? ""))
    );
  }

  if (url.pathname.startsWith("/api/")) {
    return Response.json({ error: "Not Found", path: url.pathname }, { status: 404 });
  }

  if (request.method === "GET" || request.method === "HEAD") {
    // html_handling redirects /index.html to / with an empty body. Follow that
    // once so crawlers receive the shell at the original URL with status 200.
    let shell = await env.ASSETS.fetch(
      new Request(new URL("/index.html", request.url), request),
    );
    if (shell.status >= 300 && shell.status < 400) {
      const location = shell.headers.get("Location");
      if (location) {
        shell = await env.ASSETS.fetch(
          new Request(new URL(location, request.url), request),
        );
      }
    }
    const headers = new Headers(shell.headers);
    headers.delete("Location");
    return new Response(shell.body, { status: 200, headers });
  }

  return new Response(null, { status: 404 });
}
