import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { PlayoffBracketMatch } from "../../shared/domain/matchup";
import { emptyBracketFrom } from "../normalize/bracketFixtures";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize/matchup";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";
import { computeLeagueManagerSheets } from "./statSheet";

const mike = "mike";
const tony = "tony";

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

function weekGames(
  week: number,
  rows: SleeperMatchup[],
  leagueSeasonId: string,
  season: string,
) {
  const entries = normalizeMatchupEntries(rows, {
    leagueSeasonId,
    season,
    week,
    ownersByRoster: new Map([
      [1, mike],
      [2, tony],
    ]),
  });
  return pairNormalizedMatchups(entries, { settings: { playoff_week_start: 15 } });
}

function championship(
  leagueSeasonId: string,
  winner: number,
  loser: number,
): PlayoffBracketMatch {
  return {
    leagueSeasonId,
    bracket: "winners",
    round: 1,
    match: 1,
    placement: 1,
    team1RosterSlotId: winner,
    team2RosterSlotId: loser,
    winnerRosterSlotId: winner,
    loserRosterSlotId: loser,
    ...emptyBracketFrom,
    availability: available(),
  };
}

describe("scoring titles", () => {
  it("awards the regular-season points leader on a completed season", () => {
    const matchups = weekGames(1, [dto(1, 1, 120), dto(2, 1, 100)], "lg-2024", "2024");
    const sheets = computeLeagueManagerSheets({
      matchups,
      leagueSeasons: [{ leagueSeasonId: "lg-2024", season: "2024", status: "complete" }],
      winnersBracketBySeason: new Map(),
      leagueAverageMatchBySeason: new Map(),
      managers: [
        { managerId: mike, snapshots: [] },
        { managerId: tony, snapshots: [] },
      ],
    });

    expect(sheets.get(mike)?.scoringTitles).toBe(1);
    expect(sheets.get(mike)?.scoringTitleSeasons).toEqual(["2024"]);
    expect(sheets.get(tony)?.scoringTitles).toBe(0);
  });

  it("gives both managers the scoring title when points for are tied", () => {
    const matchups = weekGames(
      1,
      [dto(1, 1, 110.25), dto(2, 1, 110.25)],
      "lg-2024",
      "2024",
    );
    const sheets = computeLeagueManagerSheets({
      matchups,
      leagueSeasons: [{ leagueSeasonId: "lg-2024", season: "2024" }],
      winnersBracketBySeason: new Map(),
      leagueAverageMatchBySeason: new Map(),
      managers: [
        { managerId: mike, snapshots: [] },
        { managerId: tony, snapshots: [] },
      ],
    });

    expect(sheets.get(mike)?.scoringTitles).toBe(1);
    expect(sheets.get(tony)?.scoringTitles).toBe(1);
  });

  it("does not award a scoring title for the in-progress current season", () => {
    const completed = weekGames(1, [dto(1, 1, 120), dto(2, 1, 90)], "lg-2024", "2024");
    const current = weekGames(1, [dto(1, 1, 40), dto(2, 1, 200)], "lg-2025", "2025");
    const sheets = computeLeagueManagerSheets({
      matchups: [...completed, ...current],
      leagueSeasons: [
        { leagueSeasonId: "lg-2024", season: "2024", status: "complete" },
        {
          leagueSeasonId: "lg-2025",
          season: "2025",
          status: "in_season",
          isCurrentSeason: true,
        },
      ],
      winnersBracketBySeason: new Map(),
      leagueAverageMatchBySeason: new Map(),
      managers: [
        { managerId: mike, snapshots: [] },
        { managerId: tony, snapshots: [] },
      ],
    });

    expect(sheets.get(mike)?.scoringTitles).toBe(1);
    expect(sheets.get(mike)?.scoringTitleSeasons).toEqual(["2024"]);
    expect(sheets.get(tony)?.scoringTitles).toBe(0);
  });

  it("still counts championships independently of scoring titles", () => {
    const matchups = weekGames(1, [dto(1, 1, 80), dto(2, 1, 140)], "lg-2024", "2024");
    const sheets = computeLeagueManagerSheets({
      matchups,
      leagueSeasons: [{ leagueSeasonId: "lg-2024", season: "2024" }],
      winnersBracketBySeason: new Map([["lg-2024", [championship("lg-2024", 1, 2)]]]),
      leagueAverageMatchBySeason: new Map(),
      managers: [
        { managerId: mike, snapshots: [] },
        { managerId: tony, snapshots: [] },
      ],
    });

    expect(sheets.get(mike)?.championships).toBe(1);
    expect(sheets.get(mike)?.scoringTitles).toBe(0);
    expect(sheets.get(tony)?.runnerUpFinishes).toBe(1);
    expect(sheets.get(tony)?.scoringTitles).toBe(1);
  });
});
