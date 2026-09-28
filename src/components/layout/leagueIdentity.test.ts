import { describe, expect, it } from "vitest";
import { leagueInitials, leagueMetaLine } from "./leagueIdentity";
import type { LeagueChrome } from "./shell/leagueChrome";

function chrome(overrides: Partial<LeagueChrome> = {}): LeagueChrome {
  return {
    leagueId: "1",
    name: "League",
    leagueType: null,
    totalRosters: null,
    avatarUrl: null,
    firstSeason: null,
    ...overrides,
  };
}

describe("leagueInitials", () => {
  it("uses the first letter of each of the first two words", () => {
    expect(leagueInitials("The Big League")).toBe("TB");
  });

  it("uses the first two letters of a one-word name", () => {
    expect(leagueInitials("Dynasty")).toBe("DY");
  });

  it("falls back when the name is empty or blank", () => {
    expect(leagueInitials("")).toBe("LG");
    expect(leagueInitials("   ")).toBe("LG");
  });

  it("keeps numbers and skips words that are only symbols", () => {
    expect(leagueInitials("12 Team")).toBe("1T");
    expect(leagueInitials("!!! League")).toBe("LE");
    expect(leagueInitials("A & B")).toBe("AB");
  });
});

describe("leagueMetaLine", () => {
  it("returns null when there is nothing to show", () => {
    expect(leagueMetaLine(chrome())).toBeNull();
  });

  it("formats the league type", () => {
    expect(leagueMetaLine(chrome({ leagueType: "Keeper" }))).toBe("Keeper");
  });

  it("uses team or teams based on the roster count", () => {
    expect(leagueMetaLine(chrome({ totalRosters: 1 }))).toBe("1 team");
    expect(leagueMetaLine(chrome({ totalRosters: 12 }))).toBe("12 teams");
  });

  it("adds the first season and joins the parts", () => {
    expect(
      leagueMetaLine(
        chrome({ leagueType: "Keeper", totalRosters: 12, firstSeason: "2019" }),
      ),
    ).toBe("Keeper · 12 teams · Since 2019");
  });
});
