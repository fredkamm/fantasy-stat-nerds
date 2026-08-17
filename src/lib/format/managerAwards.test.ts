import { describe, expect, it } from "vitest";
import { managerAwardLabel } from "./managerAwards";

describe("managerAwardLabel", () => {
  it("includes the year span when seasons are known", () => {
    expect(
      managerAwardLabel({
        kind: "champion",
        count: 2,
        seasons: ["2024", "2022"],
      }),
    ).toBe("Champion ×2 · 2022, 2024");
  });

  it("falls back to the award name when years are missing", () => {
    expect(managerAwardLabel({ kind: "scoringTitle", count: 1, seasons: [] })).toBe(
      "Top scorer",
    );
  });
});
