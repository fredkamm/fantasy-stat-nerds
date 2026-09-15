import { describe, expect, it } from "vitest";
import { managerSubtitle, managerTitle, seasonTeamLabel } from "./managerIdentity";

describe("managerIdentity", () => {
  it("uses display name as the title", () => {
    expect(
      managerTitle({
        displayName: "fredkamm",
        username: "fredkamm",
        teamName: "fredkamm",
      }),
    ).toBe("fredkamm");
  });

  it("drops username and team when they match the title", () => {
    expect(
      managerSubtitle({
        displayName: "fredkamm",
        username: "fredkamm",
        teamName: "fredkamm",
      }),
    ).toBeNull();
  });

  it("keeps a distinct handle and team", () => {
    expect(
      managerSubtitle({
        displayName: "Mike",
        username: "coolmike",
        teamName: "Mike FC",
      }),
    ).toBe("@coolmike · Mike FC");
  });

  it("uses display name when a season has no team name (Sleeper users omit username)", () => {
    expect(
      seasonTeamLabel({ teamName: null, username: null, displayName: "fredkamm" }),
    ).toBe("fredkamm");
    expect(
      seasonTeamLabel({ teamName: "", username: null, displayName: "fredkamm" }),
    ).toBe("fredkamm");
    expect(
      seasonTeamLabel({
        teamName: "Seven Costanza",
        username: null,
        displayName: "fredkamm",
      }),
    ).toBe("Seven Costanza");
  });
});
