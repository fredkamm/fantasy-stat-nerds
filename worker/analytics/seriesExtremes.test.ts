import { describe, expect, it } from "vitest";
import type { RivalryPreview } from "../../shared/api/overview";
import { pickSeriesExtremes } from "./seriesExtremes";

function series(
  overrides: Partial<RivalryPreview> & { managerBId: string },
): RivalryPreview {
  return {
    managerAId: "self",
    displayNameA: "Self",
    displayNameB: overrides.managerBId,
    games: 4,
    winsForA: 2,
    winsForB: 2,
    ties: 0,
    ...overrides,
  };
}

describe("pickSeriesExtremes", () => {
  it("ignores short series so 1-0 is not the best record", () => {
    const result = pickSeriesExtremes([
      series({ managerBId: "one", games: 1, winsForA: 1, winsForB: 0 }),
      series({ managerBId: "ten", games: 10, winsForA: 8, winsForB: 2 }),
      series({ managerBId: "bad", games: 10, winsForA: 2, winsForB: 8 }),
    ]);
    expect(result.bestRecord?.managerBId).toBe("ten");
    expect(result.worstRecord?.managerBId).toBe("bad");
  });

  it("returns nulls when no series meets the sample", () => {
    expect(
      pickSeriesExtremes([
        series({ managerBId: "one", games: 2, winsForA: 2, winsForB: 0 }),
      ]),
    ).toEqual({ bestRecord: null, worstRecord: null });
  });
});
