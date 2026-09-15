import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { PlayoffBracketMatch } from "../../shared/domain/matchup";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize/matchup";
import { emptyBracketFrom } from "../normalize/bracketFixtures";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";
import { computeManagerSeasonStats, countMissedPlayoffs } from "./season";

const mike = "mike";
const tony = "tony";
const sam = "sam";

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

function week(
  leagueSeasonId: string,
  weekNum: number,
  rows: SleeperMatchup[],
  winners: PlayoffBracketMatch[] = [],
) {
  const entries = normalizeMatchupEntries(rows, {
    leagueSeasonId,
    season: leagueSeasonId,
    week: weekNum,
    ownersByRoster: new Map([
      [1, mike],
      [2, tony],
      [3, sam],
      [4, "pat"],
    ]),
  });
  return pairNormalizedMatchups(entries, {
    settings: { playoff_week_start: 15 },
    winnersBracket: winners,
  });
}

function champ(
  leagueSeasonId: string,
  team1: number,
  team2: number,
): PlayoffBracketMatch {
  return {
    leagueSeasonId,
    bracket: "winners",
    round: 1,
    match: 1,
    placement: 1,
    team1RosterSlotId: team1,
    team2RosterSlotId: team2,
    winnerRosterSlotId: team1,
    loserRosterSlotId: team2,
    ...emptyBracketFrom,
    availability: available(),
  };
}

describe("countMissedPlayoffs", () => {
  it("does not count a season with no playoff field as a miss", () => {
    const matchups = week("2024", 1, [dto(1, 1, 100), dto(2, 1, 90)]);
    expect(
      countMissedPlayoffs({
        managerId: mike,
        seasons: [{ leagueSeasonId: "2024" }],
        snapshots: [{ leagueSeasonId: "2024", role: "primary", rosterSlotId: 1 }],
        matchups,
        winnersBracketBySeason: new Map(),
      }),
    ).toBe(0);
  });

  it("counts a primary season with playoffs and no championship-path roster as a miss", () => {
    const winners = [champ("2024", 1, 2)];
    const matchups = [
      ...week("2024", 1, [dto(1, 1, 100), dto(3, 1, 80)]),
      ...week("2024", 15, [dto(1, 15, 120), dto(2, 15, 110)], winners),
    ];
    expect(
      countMissedPlayoffs({
        managerId: sam,
        seasons: [{ leagueSeasonId: "2024" }],
        snapshots: [{ leagueSeasonId: "2024", role: "primary", rosterSlotId: 3 }],
        matchups,
        winnersBracketBySeason: new Map([["2024", winners]]),
      }),
    ).toBe(1);
    expect(
      countMissedPlayoffs({
        managerId: mike,
        seasons: [{ leagueSeasonId: "2024" }],
        snapshots: [{ leagueSeasonId: "2024", role: "primary", rosterSlotId: 1 }],
        matchups,
        winnersBracketBySeason: new Map([["2024", winners]]),
      }),
    ).toBe(0);
  });

  it("does not treat a co-owner roster slot on the championship path as an appearance", () => {
    const winners = [champ("2024", 1, 2)];
    const matchups = week("2024", 1, [dto(1, 1, 100), dto(2, 1, 90)]);
    expect(
      computeManagerSeasonStats(matchups, sam, {
        winnersBracket: winners,
        rosterSlotId: 1,
        role: "co_owner",
      }).playoffAppearance,
    ).toBe(false);
  });

  it("treats a bye on the championship path as an appearance, not a miss", () => {
    const winners = [champ("2024", 1, 2)];
    const matchups = week("2024", 1, [dto(1, 1, 100), dto(2, 1, 90)]);
    expect(
      countMissedPlayoffs({
        managerId: mike,
        seasons: [{ leagueSeasonId: "2024" }],
        snapshots: [{ leagueSeasonId: "2024", role: "primary", rosterSlotId: 1 }],
        matchups,
        winnersBracketBySeason: new Map([["2024", winners]]),
      }),
    ).toBe(0);
    expect(
      computeManagerSeasonStats(matchups, mike, {
        winnersBracket: winners,
        rosterSlotId: 1,
      }).playoffAppearance,
    ).toBe(true);
  });

  it("ignores co-owner-only seasons", () => {
    const winners = [champ("2024", 1, 2)];
    const matchups = week("2024", 15, [dto(1, 15, 120), dto(2, 15, 110)], winners);
    expect(
      countMissedPlayoffs({
        managerId: sam,
        seasons: [{ leagueSeasonId: "2024" }],
        snapshots: [{ leagueSeasonId: "2024", role: "co_owner", rosterSlotId: null }],
        matchups,
        winnersBracketBySeason: new Map([["2024", winners]]),
      }),
    ).toBe(0);
  });

  it("does not count an unstarted current season as a miss", () => {
    const stub = [champ("2026", 1, 2)];
    expect(
      countMissedPlayoffs({
        managerId: mike,
        seasons: [{ leagueSeasonId: "2026", status: "pre_draft" }],
        snapshots: [{ leagueSeasonId: "2026", role: "primary", rosterSlotId: 1 }],
        matchups: [],
        winnersBracketBySeason: new Map([["2026", stub]]),
      }),
    ).toBe(0);
  });
});
