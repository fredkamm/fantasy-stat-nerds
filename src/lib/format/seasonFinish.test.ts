import { describe, expect, it } from "vitest";
import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";
import { seasonFinishLabel } from "./seasonFinish";

function row(overrides: Partial<ManagerSeasonRow>): ManagerSeasonRow {
  return {
    season: "2022",
    leagueSeasonId: "lg-2022",
    record: { wins: 7, losses: 7, ties: 0 },
    playoffRecord: { wins: 0, losses: 0, ties: 0 },
    medianRecord: null,
    overallRecord: { wins: 7, losses: 7, ties: 0 },
    finish: null,
    playoffAppearance: false,
    championship: false,
    runnerUp: false,
    playoffField: false,
    status: "in_season",
    isCurrentSeason: false,
    teamName: "Bad year",
    displayName: "Mike",
    username: "mike",
    pointsFor: 1888.5,
    ...overrides,
  };
}

describe("seasonFinishLabel", () => {
  it("does not treat a past year as in season even if Sleeper status is in_season", () => {
    expect(
      seasonFinishLabel(
        row({ season: "2022", isCurrentSeason: false, status: "in_season" }),
      ),
    ).toBe("Missed playoffs");
  });

  it("keeps Champion / Playoffs ahead of missed", () => {
    expect(seasonFinishLabel(row({ championship: true, playoffAppearance: true }))).toBe(
      "Champion",
    );
    expect(
      seasonFinishLabel(row({ playoffAppearance: true, isCurrentSeason: true })),
    ).toBe("Playoffs");
  });
});
