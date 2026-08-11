import { describe, expect, it } from "vitest";
import { mapSleeperLeagueType, sleeperAvatarUrl } from "./display";

describe("sleeper display helpers", () => {
  it("builds avatar urls", () => {
    expect(sleeperAvatarUrl("abc")).toBe("https://sleepercdn.com/avatars/thumbs/abc");
    expect(sleeperAvatarUrl(null)).toBeNull();
  });

  it("maps known league types only", () => {
    expect(mapSleeperLeagueType({ type: 2 })).toBe("Dynasty");
    expect(mapSleeperLeagueType({ type: 99 })).toBeNull();
    expect(mapSleeperLeagueType(null)).toBeNull();
  });
});
