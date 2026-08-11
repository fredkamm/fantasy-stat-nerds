import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearPlayerCatalogCache,
  getCachedPlayerCatalog,
  PLAYER_CATALOG_TTL_MS,
} from "./playerCatalog";
import type { SleeperClient } from "./client";

afterEach(() => {
  clearPlayerCatalogCache();
});

describe("getCachedPlayerCatalog", () => {
  it("fetches once and serves from cache within TTL", async () => {
    const getNflPlayers = vi.fn().mockResolvedValue({
      "4046": {
        player_id: "4046",
        first_name: "Justin",
        last_name: "Jefferson",
        full_name: "Justin Jefferson",
        position: "WR",
        team: "MIN",
        status: "Active",
        active: true,
        number: 18,
        fantasy_positions: ["WR"],
      },
    });
    const client = { getNflPlayers } as unknown as SleeperClient;

    const first = await getCachedPlayerCatalog(client, { now: 1_000 });
    const second = await getCachedPlayerCatalog(client, { now: 1_000 + 60_000 });
    expect(getNflPlayers).toHaveBeenCalledTimes(1);
    expect(first.get("4046")?.fullName).toBe("Justin Jefferson");
    expect(second.get("4046")?.fullName).toBe("Justin Jefferson");
  });

  it("refetches after TTL expires", async () => {
    const getNflPlayers = vi.fn().mockResolvedValue({});
    const client = { getNflPlayers } as unknown as SleeperClient;

    await getCachedPlayerCatalog(client, { now: 0, ttlMs: 100 });
    await getCachedPlayerCatalog(client, { now: 200, ttlMs: 100 });
    expect(getNflPlayers).toHaveBeenCalledTimes(2);
  });

  it("dedupes concurrent inflight catalog fetches", async () => {
    let resolveFetch!: (value: Record<string, never>) => void;
    const getNflPlayers = vi.fn(
      () =>
        new Promise<Record<string, never>>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const client = { getNflPlayers } as unknown as SleeperClient;

    const a = getCachedPlayerCatalog(client);
    const b = getCachedPlayerCatalog(client);
    resolveFetch({});
    await Promise.all([a, b]);
    expect(getNflPlayers).toHaveBeenCalledTimes(1);
    expect(PLAYER_CATALOG_TTL_MS).toBeGreaterThan(0);
  });
});
