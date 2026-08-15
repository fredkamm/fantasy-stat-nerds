import { describe, expect, it } from "vitest";
import { managerSubtitle, managerTitle } from "./managerIdentity";

describe("managerIdentity", () => {
  it("uses display name as the title", () => {
    expect(
      managerTitle({ displayName: "fredkamm", username: "fredkamm", teamName: "fredkamm" }),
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

  it("never prints unavailable", () => {
    expect(
      managerSubtitle({ displayName: "Mike", username: null, teamName: null }),
    ).toBeNull();
  });
});
