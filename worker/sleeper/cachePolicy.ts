/**
 * Central Sleeper origin-cache TTLs. Cache expires; Sleeper stays source of truth.
 * Never treat these entries as a historical store.
 */
export const SLEEPER_CACHE_TTL_SECONDS = {
  live: 60,
  historical: 86_400,
  nflState: 60,
  discovery: 120,
  playerCatalog: 604_800,
} as const;

export type SleeperFetchOptions = {
  cacheTtlSeconds?: number;
};

export function sleeperTtlForSeason(isCurrentSeason: boolean): number {
  return isCurrentSeason
    ? SLEEPER_CACHE_TTL_SECONDS.live
    : SLEEPER_CACHE_TTL_SECONDS.historical;
}

export function sleeperTtlFromPath(path: string): number {
  const normalized = (path.split("?")[0] ?? path).replace(/\/$/, "") || "/";
  if (normalized.endsWith("/state/nfl")) return SLEEPER_CACHE_TTL_SECONDS.nflState;
  if (normalized.endsWith("/players/nfl")) return SLEEPER_CACHE_TTL_SECONDS.playerCatalog;
  if (normalized.includes("/user/")) return SLEEPER_CACHE_TTL_SECONDS.discovery;
  return SLEEPER_CACHE_TTL_SECONDS.live;
}

export function isLeagueIdentityPath(path: string): boolean {
  const normalized = (path.split("?")[0] ?? path).replace(/\/$/, "") || "/";
  return /^\/league\/[^/]+$/.test(normalized);
}

/** After a league identity GET, completed seasons can use the historical TTL. */
export function sleeperTtlForLeagueBody(raw: unknown, fallbackSeconds: number): number {
  if (!raw || typeof raw !== "object") return fallbackSeconds;
  const status = "status" in raw ? raw.status : null;
  if (status === "complete") return SLEEPER_CACHE_TTL_SECONDS.historical;
  return fallbackSeconds;
}
