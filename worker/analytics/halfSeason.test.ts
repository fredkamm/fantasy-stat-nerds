import { describe, expect, it } from "vitest";
import {
  computeTopScorerInWeekRange,
  FIRST_HALF_END_WEEK,
  FIRST_HALF_START_WEEK,
  secondHalfEndWeek,
  SECOND_HALF_START_WEEK,
} from "./halfSeason";
import { MIKE, scoredWeek, TONY } from "../normalize/matchupWeekFixture";

describe("secondHalfEndWeek", () => {
  it("ends the week before playoff_week_start even if later weeks are not loaded", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 10, mike: 110, tony: 80 }),
    ];
    expect(secondHalfEndWeek(matchups, 15)).toBe(14);
  });

  it("does not extend into playoff weeks when the first bracketed game is week 16", () => {
    const matchups = [
      ...scoredWeek({ week: 14, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 15, mike: 200, tony: 50, bracketed: false }),
      ...scoredWeek({ week: 16, mike: 120, tony: 110 }),
    ];
    expect(matchups[1]?.stage).toBe("unknown");
    expect(secondHalfEndWeek(matchups, 15)).toBe(14);
  });

  it("falls back to the latest regular week when playoff start is unknown", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 10, mike: 110, tony: 80 }),
    ];
    expect(secondHalfEndWeek(matchups)).toBe(10);
  });

  it("omits the 2nd half when playoffs start before week 8", () => {
    expect(
      secondHalfEndWeek(
        scoredWeek({ week: 1, mike: 100, tony: 90, playoffWeekStart: 2 }),
        2,
      ),
    ).toBeNull();
  });
});

describe("computeTopScorerInWeekRange", () => {
  it("sums regular-season points in weeks 1-7 for the first-half leader", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 7, mike: 80, tony: 110 }),
      ...scoredWeek({ week: 8, mike: 200, tony: 50 }),
    ];
    const leader = computeTopScorerInWeekRange(
      matchups,
      FIRST_HALF_START_WEEK,
      FIRST_HALF_END_WEEK,
    );
    expect(leader?.managerId).toBe(TONY);
    expect(leader?.points).toBe(200);
  });

  it("sums weeks 8 through the last regular week and ignores playoff scores", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 300, tony: 50 }),
      ...scoredWeek({ week: 8, mike: 90, tony: 100 }),
      ...scoredWeek({ week: 14, mike: 80, tony: 70 }),
      ...scoredWeek({ week: 15, mike: 10, tony: 400 }),
    ];
    const end = secondHalfEndWeek(matchups, 15);
    expect(end).toBe(14);
    const leader = computeTopScorerInWeekRange(matchups, SECOND_HALF_START_WEEK, end!);
    expect(leader?.managerId).toBe(MIKE);
    expect(leader?.points).toBe(170);
  });

  it("returns null when the range is empty", () => {
    expect(
      computeTopScorerInWeekRange(scoredWeek({ week: 1, mike: 100, tony: 90 }), 8, 1),
    ).toBeNull();
  });
});
