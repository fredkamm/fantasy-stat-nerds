import { describe, expect, it } from "vitest";
import { formatRecordSplit } from "./record";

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
