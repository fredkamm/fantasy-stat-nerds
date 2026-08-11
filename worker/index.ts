import { readWorkerEnv } from "./env";
import { createHealthResponse } from "./routes/health";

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

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not Found", path: url.pathname }, { status: 404 });
    }

    // Non-API requests fall through to static assets / SPA handling.
    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
