import { describe, expect, it } from "vitest";
import {
  formatPct,
  formatRecord,
  formatRecordSplit,
  formatSigned,
  recordGames,
} from "./record";

describe("formatRecord", () => {
  it("renders a dash when no games have been played", () => {
    expect(formatRecord(0, 0)).toBe("—");
    expect(formatRecord({ wins: 0, losses: 0, ties: 0 })).toBe("—");
    expect(recordGames({ wins: 0, losses: 0, ties: 0 })).toBe(0);
    expect(recordGames({ wins: 8, losses: 5, ties: 1 })).toBe(14);
  });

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

describe("formatRecordSplit", () => {
  it("returns H2H only when median is off", () => {
    expect(formatRecordSplit({ wins: 8, losses: 6, ties: 0 }, null)).toEqual([
      { label: "H2H", value: "8-6" },
    ]);
  });

  it("returns Overall, H2H, and Median when median is on", () => {
    expect(
      formatRecordSplit({ wins: 8, losses: 6, ties: 0 }, { wins: 4, losses: 2, ties: 1 }),
    ).toEqual([
      { label: "Overall", value: "12-8-1" },
      { label: "H2H", value: "8-6" },
      { label: "Median", value: "4-2-1" },
    ]);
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

describe("formatSigned", () => {
  it("renders a dash for null", () => {
    expect(formatSigned(null)).toBe("—");
  });

  it("prefixes positives and keeps the minus on negatives", () => {
    expect(formatSigned(5.51)).toBe("+5.5");
    expect(formatSigned(5.56)).toBe("+5.6");
    expect(formatSigned(-1.8)).toBe("-1.8");
    expect(formatSigned(0)).toBe("0.0");
  });
});
