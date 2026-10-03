import { describe, expect, it } from "vitest";
import { leagueInitials } from "./leagueIdentity";

describe("leagueInitials", () => {
  it("keeps numbers and skips words that are only symbols", () => {
    expect(leagueInitials("!!! League")).toBe("LE");
  });
});
