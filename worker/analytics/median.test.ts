import { describe, expect, it } from "vitest";
import {
  computeMedianWins,
  computeSeasonMedianWins,
  medianOf,
  recordFromMedian,
} from "./median";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize/matchup";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";

const mike = "mike";
const tony = "tony";
const sam = "sam";
const pat = "pat";

function dto(rosterId: number, matchupId: number, points: number): SleeperMatchup {
  return {
    roster_id: rosterId,
    matchup_id: matchupId,
    points,
    custom_points: null,
    starters: [],
    players: [],
  };
}

function week(weekNum: number, rows: SleeperMatchup[], playoffWeekStart = 15) {
  const entries = normalizeMatchupEntries(rows, {
    leagueSeasonId: "lg-1",
    season: "2024",
    week: weekNum,
    ownersByRoster: new Map([
      [1, mike],
      [2, tony],
      [3, sam],
      [4, pat],
    ]),
  });
  return pairNormalizedMatchups(entries, {
    settings: { playoff_week_start: playoffWeekStart },
  });
}

describe("medianOf", () => {
  it("averages the two middle scores when the field is even", () => {
    expect(medianOf([80, 90, 100, 120])).toBe(95);
    expect(medianOf([40, 50, 60, 70, 80, 170.48, 178.54, 190, 200, 210])).toBe(125.24);
  });

  it("uses the middle score when the field is odd", () => {
    expect(medianOf([3, 1, 2])).toBe(2);
  });
});

describe("computeMedianWins", () => {
  it("awards a win only when a team beats the weekly median", () => {
    const matchups = week(1, [
      dto(1, 1, 120),
      dto(2, 1, 100),
      dto(3, 2, 90),
      dto(4, 2, 80),
    ]);
    const enabled = new Map([["lg-1", true]]);
    const { wins, losses, ties, seasons } = computeMedianWins(matchups, enabled);
    // Scores 120, 100, 90, 80 — median (100+90)/2 = 95. Mike and Tony above.
    expect(wins[mike]).toBe(1);
    expect(wins[tony]).toBe(1);
    expect(losses[sam]).toBe(1);
    expect(losses[pat]).toBe(1);
    expect(wins[sam] ?? 0).toBe(0);
    expect(wins[pat] ?? 0).toBe(0);
    expect(ties[mike] ?? 0).toBe(0);
    expect(seasons[mike]).toBe(1);
  });

  it("counts a median tie when a score equals the weekly median", () => {
    const matchups = week(1, [
      dto(1, 1, 120),
      dto(2, 1, 95),
      dto(3, 2, 95),
      dto(4, 2, 80),
    ]);
    const { wins, losses, ties } = computeMedianWins(matchups, new Map([["lg-1", true]]));
    // Scores 120, 95, 95, 80 — median 95. Tony and Sam tie.
    expect(wins[mike]).toBe(1);
    expect(ties[tony]).toBe(1);
    expect(ties[sam]).toBe(1);
    expect(losses[pat]).toBe(1);
  });

  it("ignores seasons without league average match", () => {
    const matchups = week(1, [dto(1, 1, 120), dto(2, 1, 100)]);
    const { wins } = computeMedianWins(matchups, new Map([["lg-1", false]]));
    expect(wins[mike] ?? 0).toBe(0);
  });

  it("does not count playoff weeks", () => {
    const matchups = week(15, [dto(1, 1, 200), dto(2, 1, 10)], 15);
    const { wins, seasons } = computeMedianWins(matchups, new Map([["lg-1", true]]));
    expect(wins[mike] ?? 0).toBe(0);
    expect(seasons[mike] ?? 0).toBe(0);
  });

  it("includes bye and unpaired scores in the weekly median field", () => {
    const matchups = week(1, [dto(1, 1, 120), dto(2, 1, 100), dto(3, 99, 90)]);
    const { wins, losses } = computeMedianWins(matchups, new Map([["lg-1", true]]));
    // Scores 120, 100, 90 — median 100. Mike above, Tony ties, Sam below.
    expect(wins[mike]).toBe(1);
    expect(losses[sam]).toBe(1);
  });

  it("does not award median results for a week that is still in progress", () => {
    const entries = normalizeMatchupEntries(
      [dto(1, 1, 174.4), dto(2, 1, 143.74), dto(3, 2, 160), dto(4, 2, 90)],
      {
        leagueSeasonId: "lg-1",
        season: "2026",
        week: 3,
        ownersByRoster: new Map([
          [1, mike],
          [2, tony],
          [3, sam],
          [4, pat],
        ]),
      },
    );
    const live = pairNormalizedMatchups(entries, {
      settings: { playoff_week_start: 15 },
      weekInProgress: true,
    });
    const finished = week(1, [
      dto(1, 1, 120),
      dto(2, 1, 100),
      dto(3, 2, 90),
      dto(4, 2, 80),
    ]);
    const { wins, losses } = computeMedianWins(
      [...finished, ...live],
      new Map([["lg-1", true]]),
    );
    expect(wins[mike]).toBe(1);
    expect(wins[tony]).toBe(1);
    expect(losses[sam]).toBe(1);
    expect(losses[pat]).toBe(1);
  });

  it("does not count unplayed 0-0 weeks as median ties", () => {
    const matchups = week(1, [dto(1, 1, 0), dto(2, 1, 0), dto(3, 2, 0), dto(4, 2, 0)]);
    const { wins, losses, ties, seasons } = computeMedianWins(
      matchups,
      new Map([["lg-1", true]]),
    );
    expect(wins[mike] ?? 0).toBe(0);
    expect(losses[mike] ?? 0).toBe(0);
    expect(ties[mike] ?? 0).toBe(0);
    expect(seasons[mike] ?? 0).toBe(0);
  });

  it("does not count a median-enabled season with no regular-season games", () => {
    const scored = week(1, [dto(1, 1, 120), dto(2, 1, 100)]);
    const { seasons } = computeMedianWins(
      scored,
      new Map([
        ["lg-1", true],
        ["lg-2", true],
      ]),
    );
    expect(seasons[mike]).toBe(1);
  });
});

describe("recordFromMedian", () => {
  it("returns null when median is off", () => {
    expect(recordFromMedian(null, mike)).toBeNull();
  });

  it("reads a manager line out of a median table", () => {
    const median = computeMedianWins(
      week(1, [dto(1, 1, 120), dto(2, 1, 100)]),
      new Map([["lg-1", true]]),
    );
    expect(recordFromMedian(median, mike)).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(recordFromMedian(median, tony)).toEqual({ wins: 0, losses: 1, ties: 0 });
  });
});

describe("computeSeasonMedianWins", () => {
  it("returns null when that season does not use median", () => {
    expect(
      computeSeasonMedianWins(
        week(1, [dto(1, 1, 120), dto(2, 1, 100)]),
        new Map([["lg-1", false]]),
        "lg-1",
      ),
    ).toBeNull();
  });
});
