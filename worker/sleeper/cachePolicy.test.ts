import { describe, expect, it } from "vitest";
import {
  isLeagueIdentityPath,
  sleeperTtlForLeagueBody,
  sleeperTtlForSeason,
  sleeperTtlFromPath,
  SLEEPER_CACHE_TTL_SECONDS,
} from "./cachePolicy";

describe("sleeper cache policy", () => {
  it("uses historical TTL for completed seasons", () => {
    expect(sleeperTtlForSeason(false)).toBe(SLEEPER_CACHE_TTL_SECONDS.historical);
    expect(sleeperTtlForSeason(true)).toBe(SLEEPER_CACHE_TTL_SECONDS.live);
  });

  it("classifies paths", () => {
    expect(sleeperTtlFromPath("/state/nfl")).toBe(SLEEPER_CACHE_TTL_SECONDS.nflState);
    expect(sleeperTtlFromPath("/players/nfl")).toBe(
      SLEEPER_CACHE_TTL_SECONDS.playerCatalog,
    );
    expect(sleeperTtlFromPath("/user/abc")).toBe(SLEEPER_CACHE_TTL_SECONDS.discovery);
    expect(sleeperTtlFromPath("/league/1/matchups/3")).toBe(
      SLEEPER_CACHE_TTL_SECONDS.live,
    );
  });

  it("detects league identity paths", () => {
    expect(isLeagueIdentityPath("/league/123")).toBe(true);
    expect(isLeagueIdentityPath("/league/123/matchups/1")).toBe(false);
  });

  it("promotes complete league bodies to historical TTL", () => {
    expect(sleeperTtlForLeagueBody({ status: "complete" }, 60)).toBe(
      SLEEPER_CACHE_TTL_SECONDS.historical,
    );
    expect(sleeperTtlForLeagueBody({ status: "in_season" }, 60)).toBe(60);
  });
});
