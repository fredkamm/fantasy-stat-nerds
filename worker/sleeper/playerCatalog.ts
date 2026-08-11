/**
 * Short-lived in-memory cache for Sleeper GET /players/nfl.
 * Never persisted to an application database. Not fetched per player.
 */

import type { Player } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import { normalizePlayerCatalog } from "../normalize/player";
import type { SleeperClient } from "./client";

/** Large payload — refresh about hourly within a Worker isolate. */
export const PLAYER_CATALOG_TTL_MS = 60 * 60 * 1000;

type CatalogEntry = {
  playersById: Map<PlayerId, Player>;
  expiresAt: number;
};

let entry: CatalogEntry | null = null;
let inflight: Promise<ReadonlyMap<PlayerId, Player>> | null = null;

export async function getCachedPlayerCatalog(
  client: SleeperClient,
  options?: { now?: number; ttlMs?: number },
): Promise<ReadonlyMap<PlayerId, Player>> {
  const now = options?.now ?? Date.now();
  const ttlMs = options?.ttlMs ?? PLAYER_CATALOG_TTL_MS;

  if (entry && now < entry.expiresAt) {
    return entry.playersById;
  }

  if (inflight) {
    return inflight;
  }

  inflight = (async () => {
    const raw = await client.getNflPlayers();
    const catalog = normalizePlayerCatalog(raw);
    const playersById = new Map<PlayerId, Player>();
    for (const player of catalog) {
      if (player.playerId) playersById.set(player.playerId, player);
    }
    entry = {
      playersById,
      expiresAt: (options?.now ?? Date.now()) + ttlMs,
    };
    return playersById;
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}

/** Test helper — clears isolate cache between cases. */
export function clearPlayerCatalogCache(): void {
  entry = null;
  inflight = null;
}

export function playerCatalogCacheStats(): {
  cached: boolean;
  expiresAt: number | null;
} {
  return {
    cached: entry != null,
    expiresAt: entry?.expiresAt ?? null,
  };
}
