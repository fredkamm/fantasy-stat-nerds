import { describe, expect, it } from "vitest";
import { formatFirstRoundPick } from "./draftPick";

describe("formatFirstRoundPick", () => {
  it("formats a draft slot as 1.05", () => {
    expect(formatFirstRoundPick({ draftSlot: 5, pickNo: 5 })).toBe("1.05");
  });

  it("falls back to overall pick number", () => {
    expect(formatFirstRoundPick({ draftSlot: null, pickNo: 12 })).toBe("1.12");
  });

  it("returns 1st when both are missing", () => {
    expect(formatFirstRoundPick({ draftSlot: null, pickNo: null })).toBe("1st");
  });
});
