import { describe, expect, it } from "vitest";
import { formatPct, formatRecord } from "./record";

describe("formatRecord", () => {
  it("omits ties when zero", () => {
    expect(formatRecord(8, 6)).toBe("8-6");
    expect(formatRecord(8, 6, 0)).toBe("8-6");
    expect(formatRecord({ wins: 8, losses: 6, ties: 0 })).toBe("8-6");
  });

  it("includes ties when present", () => {
    expect(formatRecord(8, 5, 1)).toBe("8-5-1");
    expect(formatRecord({ wins: 8, losses: 5, ties: 1 })).toBe("8-5-1");
  });
});

describe("formatPct", () => {
  it("renders a dash for null", () => {
    expect(formatPct(null)).toBe("—");
  });

  it("rounds to one decimal percent", () => {
    expect(formatPct(1)).toBe("100%");
    expect(formatPct(0.555)).toBe("55.5%");
  });
});
