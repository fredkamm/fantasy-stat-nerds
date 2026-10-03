import { describe, expect, it } from "vitest";
import { leagueChromeForPath } from "./shell/leagueChromePath";

describe("leagueChromeForPath", () => {
  const league = { leagueId: "123" };

  it("does not treat a longer id as the same league", () => {
    expect(leagueChromeForPath("/leagues/1234", league)).toBeNull();
    expect(leagueChromeForPath("/leagues/123", league)).toBe(league);
    expect(leagueChromeForPath("/leagues/123/seasons", league)).toBe(league);
  });
});
