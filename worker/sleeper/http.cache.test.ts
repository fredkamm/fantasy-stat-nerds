import { describe, expect, it, vi } from "vitest";
import { SleeperHttpClient } from "./http";
import type { SleeperOriginCache } from "./originCache";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function memoryCache(): SleeperOriginCache {
  const map = new Map<string, Response>();
  return {
    match: async (request) => {
      const hit = map.get(request.url);
      return hit?.clone();
    },
    put: async (request, response) => {
      map.set(request.url, response.clone());
    },
  };
}

describe("Sleeper origin cache", () => {
  it("serves a second GET from cache without calling fetch", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ week: 1, season: "2026" }));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      originCache: memoryCache(),
      logger: () => undefined,
    });

    const first = await http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw);
    const second = await http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw);

    expect(first.data).toEqual({ week: 1, season: "2026" });
    expect(second.data).toEqual({ week: 1, season: "2026" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("does not cache when originCache is disabled", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ week: 1 }));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      originCache: null,
      logger: () => undefined,
    });

    await http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw);
    await http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
