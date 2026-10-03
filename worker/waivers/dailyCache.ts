import type { SleeperOriginCache } from "../sleeper/originCache";

const DAILY_TTL_SECONDS = 86_400;
const memory = new Map<string, { expiresAt: number; value: unknown }>();

function cacheStore(): SleeperOriginCache | null {
  try {
    const stores = (globalThis as { caches?: { default?: SleeperOriginCache } }).caches;
    return stores?.default ?? null;
  } catch {
    return null;
  }
}

function cacheRequest(key: string): Request {
  return new Request(`https://fsn.invalid/waivers/${key}`, { method: "GET" });
}

/** Shared 24-hour cache for bid history and proven/offense ranks. */
export async function readDailyCache<T>(
  key: string,
  now = Date.now(),
): Promise<T | null> {
  const hit = memory.get(key);
  if (hit && hit.expiresAt > now) return hit.value as T;

  const cache = cacheStore();
  if (!cache) return null;
  try {
    const response = await cache.match(cacheRequest(key));
    if (!response) return null;
    const value = (await response.json()) as T;
    memory.set(key, { expiresAt: now + DAILY_TTL_SECONDS * 1000, value });
    return value;
  } catch {
    return null;
  }
}

export async function writeDailyCache(
  key: string,
  value: unknown,
  now = Date.now(),
): Promise<void> {
  memory.set(key, { expiresAt: now + DAILY_TTL_SECONDS * 1000, value });
  const cache = cacheStore();
  if (!cache) return;
  try {
    const response = new Response(JSON.stringify(value), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${DAILY_TTL_SECONDS}`,
      },
    });
    await cache.put(cacheRequest(key), response);
  } catch {
    // Cache is optional. The in-isolate copy still skips a second compute.
  }
}
