import { readWorkerEnv } from "./env";
import { createHealthResponse } from "./routes/health";
import {
  handleDiscoveryByUserId,
  handleDiscoveryByUsername,
  handleLeagueSummary,
} from "./routes/discovery";
import { handleLeagueHistory } from "./routes/history";
import { handleLeagueOverview } from "./routes/overview";
import { handleH2hBoard, handleH2hCompare, handleH2hSeries } from "./routes/h2h";
import { handleManagerProfile } from "./routes/managerProfile";
import {
  handleMatchupDetail,
  handleSeasonDetail,
  handleSeasonsHub,
} from "./routes/seasons";
import { handlePlayoffImplications } from "./routes/playoffImplications";
import { handleDraftsHub } from "./routes/draft";
import { handleUserPortfolio } from "./routes/portfolio";
import { handleSleeperUserLookup } from "./routes/sleeperUser";

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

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
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleDiscoveryByUsername(decodeURIComponent(discoveryByUsername[1] ?? ""));
    }

    const discoveryByUserId = url.pathname.match(/^\/api\/discovery\/by-user-id\/([^/]+)$/);
    if (discoveryByUserId) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleDiscoveryByUserId(decodeURIComponent(discoveryByUserId[1] ?? ""));
    }

    const userPortfolio = url.pathname.match(/^\/api\/users\/([^/]+)\/portfolio$/);
    if (userPortfolio) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleUserPortfolio(request, decodeURIComponent(userPortfolio[1] ?? ""));
    }

    const leagueHistory = url.pathname.match(/^\/api\/leagues\/([^/]+)\/history$/);
    if (leagueHistory) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleLeagueHistory(
        decodeURIComponent(leagueHistory[1] ?? ""),
        url.searchParams,
      );
    }

    const leagueOverview = url.pathname.match(/^\/api\/leagues\/([^/]+)\/overview$/);
    if (leagueOverview) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleLeagueOverview(request, decodeURIComponent(leagueOverview[1] ?? ""));
    }

    const h2hCompare = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h\/compare$/);
    if (h2hCompare) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleH2hCompare(decodeURIComponent(h2hCompare[1] ?? ""), url.searchParams);
    }

    const h2hBoard = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h\/board$/);
    if (h2hBoard) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleH2hBoard(
        request,
        decodeURIComponent(h2hBoard[1] ?? ""),
        url.searchParams,
      );
    }

    const h2hSeries = url.pathname.match(/^\/api\/leagues\/([^/]+)\/h2h$/);
    if (h2hSeries) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleH2hSeries(decodeURIComponent(h2hSeries[1] ?? ""), url.searchParams);
    }

    const matchupDetail = url.pathname.match(
      /^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)\/matchups\/([^/]+)\/([^/]+)$/,
    );
    if (matchupDetail) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleMatchupDetail(
        decodeURIComponent(matchupDetail[1] ?? ""),
        decodeURIComponent(matchupDetail[2] ?? ""),
        decodeURIComponent(matchupDetail[3] ?? ""),
        decodeURIComponent(matchupDetail[4] ?? ""),
      );
    }

    const playoffImplications = url.pathname.match(
      /^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)\/playoff-implications$/,
    );
    if (playoffImplications) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handlePlayoffImplications(
        request,
        decodeURIComponent(playoffImplications[1] ?? ""),
        decodeURIComponent(playoffImplications[2] ?? ""),
      );
    }

    const seasonDetail = url.pathname.match(/^\/api\/leagues\/([^/]+)\/seasons\/([^/]+)$/);
    if (seasonDetail) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleSeasonDetail(
        decodeURIComponent(seasonDetail[1] ?? ""),
        decodeURIComponent(seasonDetail[2] ?? ""),
      );
    }

    const seasonsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/seasons$/);
    if (seasonsHub) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleSeasonsHub(request, decodeURIComponent(seasonsHub[1] ?? ""));
    }

    const draftsHub = url.pathname.match(/^\/api\/leagues\/([^/]+)\/drafts$/);
    if (draftsHub) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleDraftsHub(request, decodeURIComponent(draftsHub[1] ?? ""));
    }

    const managerProfile = url.pathname.match(
      /^\/api\/leagues\/([^/]+)\/managers\/([^/]+)$/,
    );
    if (managerProfile) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleManagerProfile(
        request,
        decodeURIComponent(managerProfile[1] ?? ""),
        decodeURIComponent(managerProfile[2] ?? ""),
      );
    }

    const leagueSummary = url.pathname.match(/^\/api\/leagues\/([^/]+)$/);
    if (leagueSummary) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      return handleLeagueSummary(decodeURIComponent(leagueSummary[1] ?? ""));
    }

    const sleeperUserMatch = url.pathname.match(/^\/api\/sleeper\/user\/([^/]+)$/);
    if (sleeperUserMatch) {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      const username = decodeURIComponent(sleeperUserMatch[1] ?? "");
      return handleSleeperUserLookup(username);
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not Found", path: url.pathname }, { status: 404 });
    }

    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
