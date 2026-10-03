import { describe, expect, it } from "vitest";
import {
  isLeagueIdentityPath,
  sleeperTtlForLeagueBody,
  SLEEPER_CACHE_TTL_SECONDS,
} from "./cachePolicy";

describe("sleeper cache policy", () => {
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
