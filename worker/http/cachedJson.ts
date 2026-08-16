/** Short TTL for heavy league assemblies (overview, seasons hub, H2H, manager). */
export const HEAVY_ROUTE_CACHE_TTL_SECONDS = 90;

export function shouldBypassCache(request: Request): boolean {
  const url = new URL(request.url);
  if (url.searchParams.get("fresh") === "1") return true;
  const cacheControl = request.headers.get("Cache-Control") ?? "";
  return /\bno-cache\b/i.test(cacheControl) || /\bno-store\b/i.test(cacheControl);
}

/**
 * Cache successful JSON GETs in caches.default. Errors are never stored.
 * Bypass with ?fresh=1 or Cache-Control: no-cache.
 */
export async function withJsonCache(
  request: Request,
  build: () => Promise<Response>,
  options?: { ttlSeconds?: number },
): Promise<Response> {
  const ttlSeconds = options?.ttlSeconds ?? HEAVY_ROUTE_CACHE_TTL_SECONDS;

  if (request.method !== "GET" || shouldBypassCache(request)) {
    return build();
  }

  const cache = caches.default;
  const cacheKey = new Request(request.url, { method: "GET" });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const response = await build();
  if (!response.ok) return response;

  const headers = new Headers(response.headers);
  headers.set("Cache-Control", `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}`);
  const body = await response.arrayBuffer();
  const cached = new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  await cache.put(cacheKey, cached.clone());
  return cached;
}
