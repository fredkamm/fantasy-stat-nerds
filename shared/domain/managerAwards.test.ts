import { describe, expect, it } from "vitest";
import { buildManagerAwards } from "./managerAwards";

describe("buildManagerAwards", () => {
  it("omits unearned kinds and sorts years newest first", () => {
    expect(
      buildManagerAwards({
        championships: 2,
        championshipSeasons: ["2022", "2024"],
        runnerUpFinishes: 0,
        runnerUpSeasons: [],
        scoringTitles: 1,
        scoringTitleSeasons: ["2023"],
      }),
    ).toEqual([
      { kind: "champion", count: 2, seasons: ["2024", "2022"] },
      { kind: "scoringTitle", count: 1, seasons: ["2023"] },
    ]);
  });

  it("returns nothing when the manager has no awards", () => {
    expect(
      buildManagerAwards({
        championships: 0,
        championshipSeasons: [],
        runnerUpFinishes: 0,
        runnerUpSeasons: [],
        scoringTitles: 0,
        scoringTitleSeasons: [],
      }),
    ).toEqual([]);
  });
});
