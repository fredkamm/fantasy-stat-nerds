import { describe, expect, it } from "vitest";
import { includeInMemberDirectory } from "./membership";

describe("includeInMemberDirectory", () => {
  it("keeps current co-owners", () => {
    expect(
      includeInMemberDirectory({
        membershipStatus: "current",
        primarySeasons: [],
      }),
    ).toBe(true);
  });

  it("keeps alumni who owned a team", () => {
    expect(
      includeInMemberDirectory({
        membershipStatus: "former",
        primarySeasons: ["2023"],
      }),
    ).toBe(true);
  });

  it("drops alumni who were only co-owners", () => {
    expect(
      includeInMemberDirectory({
        membershipStatus: "former",
        primarySeasons: [],
      }),
    ).toBe(false);
  });
});
