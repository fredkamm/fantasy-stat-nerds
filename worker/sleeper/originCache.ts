export type SleeperOriginCache = {
  match: (request: Request) => Promise<Response | undefined>;
  put: (request: Request, response: Response) => Promise<void>;
};

export async function readOriginCache(
  cache: SleeperOriginCache,
  url: string,
): Promise<string | null> {
  try {
    const hit = await cache.match(new Request(url, { method: "GET" }));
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
    const request = new Request(url, { method: "GET" });
    const response = new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${ttlSeconds}`,
      },
    });
    await cache.put(request, response);
  } catch {
    // Cache is optional; Sleeper fetch already succeeded.
  }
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
