import { describe, expect, it } from "vitest";
import { lastName, playerDisplayName, playerMetaLabel } from "./playerName";

describe("playerName", () => {
  it("returns the last token", () => {
    expect(lastName("Malik Nabers")).toBe("Nabers");
  });

  it("falls back to a player id", () => {
    expect(playerDisplayName(null, "4046")).toBe("Player 4046");
  });

  it("joins position and team", () => {
    expect(playerMetaLabel({ position: "WR", team: "NYG" })).toBe("WR · NYG");
    expect(playerMetaLabel({ position: null, team: null })).toBe("—");
  });
});
