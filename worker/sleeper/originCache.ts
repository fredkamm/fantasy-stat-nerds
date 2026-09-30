export type SleeperOriginCache = {
  match: (request: Request) => Promise<Response | undefined>;
  put: (request: Request, response: Response) => Promise<void>;
};

export async function readOriginCache(
  cache: SleeperOriginCache,
  url: string,
  ttlSeconds: number,
): Promise<string | null> {
  try {
    const hit = await cache.match(cacheRequest(url, ttlSeconds));
    if (!hit) return null;
    return await hit.text();
  } catch {
    return null;
  }
}

export async function writeOriginCache(
  cache: SleeperOriginCache,
  url: string,
  body: string,
  ttlSeconds: number,
): Promise<void> {
  if (ttlSeconds < 1) return;
  try {
    const response = new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${ttlSeconds}`,
      },
    });
    await cache.put(cacheRequest(url, ttlSeconds), response);
  } catch {
    // Cache is optional; Sleeper fetch already succeeded.
  }
}

/** Players key includes the TTL so a shorter catalog policy does not keep a day-old injury list. */
function cacheRequest(url: string, ttlSeconds: number): Request {
  const keyed = new URL(url);
  if (keyed.pathname.endsWith("/players/nfl")) {
    keyed.searchParams.set("fsn_ttl", String(ttlSeconds));
  }
  return new Request(keyed, { method: "GET" });
}

export function resolveProductionCache(
  fetchImplProvided: boolean,
): SleeperOriginCache | null {
  if (fetchImplProvided) return null;
  try {
    const stores = (globalThis as { caches?: { default?: SleeperOriginCache } }).caches;
    return stores?.default ?? null;
  } catch {
    return null;
  }
}
