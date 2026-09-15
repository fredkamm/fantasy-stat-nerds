import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { averageSeasonPointsFor, topSingleGameScores } from "./scoring";

const mike = "mike";
const tony = "tony";

function game(
  leagueSeasonId: string,
  season: string,
  week: number,
  home: number,
  away: number,
): NormalizedMatchup {
  return {
    leagueSeasonId,
    season,
    week,
    matchupPairId: 1,
    kind: "two_team",
    stage: "regular",
    completed: true,
    countsAsGame: true,
    home: {
      leagueSeasonId,
      season,
      week,
      rosterSlotId: 1,
      matchupPairId: 1,
      managerId: mike,
      franchiseId: null,
      points: { kind: "value", value: home },
      sourcePoints: home,
      customPoints: null,
      starterIds: [],
      playerIds: [],
      starterPoints: [],
      playersPoints: null,
      availability: available(),
    },
    away: {
      leagueSeasonId,
      season,
      week,
      rosterSlotId: 2,
      matchupPairId: 1,
      managerId: tony,
      franchiseId: null,
      points: { kind: "value", value: away },
      sourcePoints: away,
      customPoints: null,
      starterIds: [],
      playerIds: [],
      starterPoints: [],
      playersPoints: null,
      availability: available(),
    },
    outcomeForHome: home >= away ? "win" : "loss",
    availability: available(),
  };
}

describe("averageSeasonPointsFor", () => {
  it("averages regular-season totals only over seasons with games", () => {
    const matchups = [
      game("2023", "2023", 1, 1400, 100),
      game("2024", "2024", 1, 1600, 100),
      game("2025", "2025", 1, 200, 100),
    ];
    const all = averageSeasonPointsFor(matchups, mike);
    expect(all?.seasons).toBe(3);
    expect(all?.average).toBeCloseTo(3200 / 3);

    const completed = averageSeasonPointsFor(matchups, mike, {
      skipLeagueSeasonIds: new Set(["2025"]),
    });
    expect(completed).toEqual({ average: 1500, seasons: 2 });
  });

  it("ranks the highest single-game scores", () => {
    const top = topSingleGameScores(
      [
        game("2024", "2024", 1, 120, 100),
        game("2024", "2024", 2, 90, 80),
        game("2023", "2023", 1, 150, 110),
      ],
      3,
    );
    expect(top[0]).toMatchObject({
      managerId: mike,
      score: 150,
      week: 1,
      season: "2023",
    });
    expect(top).toHaveLength(3);
  });
});
