import { describe, expect, it } from "vitest";
import {
  computeHeadToHead,
  computeLeagueAggregateStats,
  computeManagerCareerStats,
  computeManagerSeasonStats,
  computeNotableMatchups,
  currentStreak,
  findChampionshipGame,
  longestWinStreak,
  orientSeriesTo,
  seriesRecord,
} from "./index";
import type { PlayoffBracketMatch } from "../../shared/domain/matchup";
import { available } from "../../shared/domain/availability";
import {
  effectiveMatchupScore,
  normalizeMatchupEntries,
  pairNormalizedMatchups,
} from "../normalize/matchup";
import { emptyBracketFrom } from "../normalize/bracketFixtures";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";

const mike = "mike";
const tony = "tony";

function dto(
  rosterId: number,
  matchupId: number | null,
  points: number | null,
  custom?: number | null,
): SleeperMatchup {
  return {
    roster_id: rosterId,
    matchup_id: matchupId,
    points,
    custom_points: custom === undefined ? null : custom,
    starters: [],
    players: [],
  };
}

function weekGames(
  week: number,
  rows: SleeperMatchup[],
  settings: Record<string, unknown> = { playoff_week_start: 15 },
  brackets?: {
    winnersBracket?: PlayoffBracketMatch[];
    losersBracket?: PlayoffBracketMatch[];
  },
) {
  const entries = normalizeMatchupEntries(rows, {
    leagueSeasonId: "lg-1",
    season: "2024",
    week,
    ownersByRoster: new Map([
      [1, mike],
      [2, tony],
      [3, null],
    ]),
  });
  return pairNormalizedMatchups(entries, { settings, ...brackets });
}

function winnersGame(team1: number, team2: number, round = 1): PlayoffBracketMatch {
  return {
    leagueSeasonId: "lg-1",
    bracket: "winners",
    round,
    match: 1,
    placement: null,
    team1RosterSlotId: team1,
    team2RosterSlotId: team2,
    winnerRosterSlotId: team1,
    loserRosterSlotId: team2,
    ...emptyBracketFrom,
    availability: available(),
  };
}

function losersGame(team1: number, team2: number, round = 1): PlayoffBracketMatch {
  return {
    leagueSeasonId: "lg-1",
    bracket: "losers",
    round,
    match: 1,
    placement: null,
    team1RosterSlotId: team1,
    team2RosterSlotId: team2,
    winnerRosterSlotId: team1,
    loserRosterSlotId: team2,
    ...emptyBracketFrom,
    availability: available(),
  };
}

describe("effectiveMatchupScore", () => {
  it("prefers custom override including valid zero", () => {
    expect(effectiveMatchupScore(112.4, 0)).toEqual({ kind: "value", value: 0 });
    expect(effectiveMatchupScore(112.4, null)).toEqual({ kind: "value", value: 112.4 });
    expect(effectiveMatchupScore(null, null).kind).toBe("unavailable");
  });
});

describe("hand-calculated manager / H2H engine", () => {
  /**
   * Week 1 regular: Mike 110.25 vs Tony 100.10 → Mike W
   * Week 2 regular: Mike 95.5 vs Tony 95.5 → tie
   * Week 3 regular: Mike custom 0 vs Tony 80 → Tony W (zero override counts)
   * Week 4 bye for Mike (matchup 99 alone) — not a game
   * Week 15 playoffs: Mike 120 vs Tony 119.99 → Mike W
   * Incomplete week 5: Mike scored, Tony missing — not a game
   */
  const matchups = [
    ...weekGames(1, [dto(1, 1, 110.25), dto(2, 1, 100.1)]),
    ...weekGames(2, [dto(1, 2, 95.5), dto(2, 2, 95.5)]),
    ...weekGames(3, [dto(1, 3, 99, 0), dto(2, 3, 80)]),
    ...weekGames(4, [dto(1, 99, 50)]),
    ...weekGames(5, [dto(1, 5, 88), dto(2, 5, null)]),
    ...weekGames(15, [dto(1, 15, 120), dto(2, 15, 119.99)], undefined, {
      winnersBracket: [winnersGame(1, 2)],
    }),
  ];

  it("computes Mike career without bye/incomplete and separates playoffs", () => {
    const mikeStats = computeManagerCareerStats(matchups, mike);
    // Countable: W1 win, W2 tie, W3 loss, W15 win → 2-1-1
    expect(mikeStats.games).toBe(4);
    expect(mikeStats.wins).toBe(2);
    expect(mikeStats.losses).toBe(1);
    expect(mikeStats.ties).toBe(1);
    expect(mikeStats.regularSeason).toEqual({ wins: 1, losses: 1, ties: 1 });
    expect(mikeStats.playoff).toEqual({ wins: 1, losses: 0, ties: 0 });
    // PF: 110.25 + 95.5 + 0 + 120 = 325.75
    expect(mikeStats.pointsFor).toBeCloseTo(325.75, 10);
    expect(mikeStats.regularSeasonPointsFor).toBeCloseTo(205.75, 10);
    // PA: 100.1 + 95.5 + 80 + 119.99 = 395.59
    expect(mikeStats.pointsAgainst).toBeCloseTo(395.59, 10);
    expect(mikeStats.winningPercentage).toBeCloseTo((2 + 0.5) / 4, 10);
    expect(mikeStats.pointsPerGame).toBeCloseTo(205.75 / 3, 10);
    expect(mikeStats.averageMargin).toBeCloseTo((325.75 - 395.59) / 4, 10);
  });

  it("does not attribute missing-owner roster games to anyone", () => {
    // Orphan roster 3 (no manager) 90 vs Tony 100 → Tony W; orphan side increments nobody
    const orphanWeek = weekGames(6, [dto(3, 6, 90), dto(2, 6, 100)]);
    const withOrphan = [...matchups, ...orphanWeek];
    const tonyStats = computeManagerCareerStats(withOrphan, tony);
    // Base Tony 1-2-1 + W6 win → 2-2-1
    expect(tonyStats.wins).toBe(2);
    expect(tonyStats.losses).toBe(2);
    expect(tonyStats.ties).toBe(1);
    const league = computeLeagueAggregateStats(withOrphan);
    // Mike 1 H2H + Tony 2 H2H = 3; orphan win is not attributed
    expect(league.careerWinsByManager[mike]).toBe(1);
    expect(league.careerWinsByManager[tony]).toBe(2);
    expect(Object.keys(league.careerWinsByManager)).toHaveLength(2);
  });

  it("keeps replacement owners separate (Mike vs Tony already distinct ids)", () => {
    const mikeOnly = computeManagerCareerStats(matchups, mike);
    const tonyOnly = computeManagerCareerStats(matchups, tony);
    expect(mikeOnly.wins + tonyOnly.wins).toBe(3); // 2 + 1 from shared countable set
    expect(mikeOnly.managerId).not.toBe(tonyOnly.managerId);
  });

  it("computes H2H with streaks and chronological meetings", () => {
    const h2h = computeHeadToHead(matchups, mike, tony);
    expect(h2h.games).toBe(4);
    expect(h2h.winsForA).toBe(2);
    expect(h2h.winsForB).toBe(1);
    expect(h2h.ties).toBe(1);
    expect(h2h.regularSeason).toEqual({ wins: 1, losses: 1, ties: 1 });
    expect(h2h.playoff).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(h2h.pointDifferentialForA).toBeCloseTo(325.75 - 395.59, 10);
    expect(h2h.currentStreakForA).toBe("W1");
    expect(h2h.longestWinStreakForA).toBe(1);
    expect(h2h.meetings.map((m) => m.week)).toEqual([1, 2, 3, 15]);
    expect(seriesRecord(h2h, "regular")).toEqual({
      winsForA: 1,
      winsForB: 1,
      ties: 1,
      games: 3,
    });
    expect(seriesRecord(h2h, "playoff")).toEqual({
      winsForA: 1,
      winsForB: 0,
      ties: 0,
      games: 1,
    });
    expect(orientSeriesTo(h2h, tony, "regular")).toEqual({
      opponentId: mike,
      wins: 1,
      losses: 1,
      ties: 1,
      games: 3,
    });
  });

  it("does not count consolation games in H2H or career records", () => {
    const consolationWeek = weekGames(16, [dto(1, 16, 200), dto(2, 16, 50)], undefined, {
      losersBracket: [losersGame(1, 2)],
    });
    expect(consolationWeek[0]?.stage).toBe("consolation");
    const withConsolation = [
      ...weekGames(1, [dto(1, 1, 110.25), dto(2, 1, 100.1)]),
      ...consolationWeek,
    ];
    const h2h = computeHeadToHead(withConsolation, mike, tony);
    expect(h2h.games).toBe(1);
    expect(h2h.winsForA).toBe(1);
    expect(h2h.winsForB).toBe(0);
    expect(h2h.meetings.map((m) => m.week)).toEqual([1]);
    expect(h2h.pointDifferentialForA).toBeCloseTo(10.15, 10);
    expect(h2h.currentStreakForA).toBe("W1");
    const career = computeManagerCareerStats(withConsolation, mike);
    expect(career.games).toBe(1);
    expect(career.wins).toBe(1);
    expect(career.playoff).toEqual({ wins: 0, losses: 0, ties: 0 });
  });

  it("does not count unbracketed playoff-week games as H2H", () => {
    const unknownPlayoffWeek = weekGames(15, [dto(1, 15, 120), dto(2, 15, 100)]);
    expect(unknownPlayoffWeek[0]?.stage).toBe("unknown");
    const withUnknown = [
      ...weekGames(1, [dto(1, 1, 110.25), dto(2, 1, 100.1)]),
      ...unknownPlayoffWeek,
    ];
    const career = computeManagerCareerStats(withUnknown, mike);
    expect(career.regularSeason).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(career.playoff).toEqual({ wins: 0, losses: 0, ties: 0 });
    expect(career.games).toBe(1);
    const h2h = computeHeadToHead(withUnknown, mike, tony);
    expect(seriesRecord(h2h, "regular")).toEqual({
      winsForA: 1,
      winsForB: 0,
      ties: 0,
      games: 1,
    });
    expect(h2h.games).toBe(1);
  });

  it("finds notable matchups from countable games", () => {
    const notable = computeNotableMatchups(matchups);
    expect(notable.closestGame?.week).toBe(2); // tie margin 0
    expect(notable.largestMargin?.week).toBe(3); // |0-80|=80
    expect(notable.highestCombinedScore?.week).toBe(15); // 239.99
    expect(notable.highestLosingScore?.week).toBe(15); // 119.99
    expect(notable.lowestWinningScore?.week).toBe(3); // 80
  });

  it("aggregates league H2H wins (regular season only)", () => {
    const league = computeLeagueAggregateStats(matchups);
    expect(league.careerWinsByManager[mike]).toBe(1);
    expect(league.careerWinsByManager[tony]).toBe(1);
    expect(league.highestSingleGameScore?.score).toBe(120);
    expect(league.highestSingleGameScore?.managerId).toBe(mike);
  });
});

describe("streak helpers", () => {
  it("computes current and longest streaks", () => {
    expect(currentStreak(["win", "loss", "win", "win"])).toBe("W2");
    expect(longestWinStreak(["win", "win", "loss", "win"])).toBe(2);
  });
});

describe("tie precision", () => {
  it("treats scores as a tie when they match at two decimal places", () => {
    const games = weekGames(1, [dto(1, 1, 100.333333), dto(2, 1, 100.333333)]);
    expect(games[0]?.outcomeForHome).toBe("tie");
    const sleeperTie = weekGames(1, [dto(1, 1, 112.464), dto(2, 1, 112.455)]);
    expect(sleeperTie[0]?.outcomeForHome).toBe("tie");
    const almost = weekGames(1, [dto(1, 1, 100.336), dto(2, 1, 100.334)]);
    expect(almost[0]?.outcomeForHome).toBe("win");
  });
});

describe("championship placement", () => {
  function bracketGame(
    overrides: Partial<PlayoffBracketMatch> &
      Pick<PlayoffBracketMatch, "round" | "match" | "winnerRosterSlotId" | "loserRosterSlotId">,
  ): PlayoffBracketMatch {
    return {
      leagueSeasonId: "lg-1",
      bracket: "winners",
      placement: null,
      team1RosterSlotId: overrides.winnerRosterSlotId,
      team2RosterSlotId: overrides.loserRosterSlotId,
      ...emptyBracketFrom,
      availability: available(),
      ...overrides,
    };
  }

  it("uses p===1 as the championship game, not 3rd-place winners", () => {
    const winners = [
      bracketGame({
        round: 2,
        match: 3,
        placement: 1,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 3,
      }),
      bracketGame({
        round: 2,
        match: 4,
        placement: 3,
        winnerRosterSlotId: 2,
        loserRosterSlotId: 4,
      }),
    ];
    expect(findChampionshipGame(winners)?.match).toBe(3);

    const seasonGames = weekGames(1, [dto(1, 1, 110), dto(2, 1, 100)]);
    const mikeChamp = computeManagerSeasonStats(seasonGames, mike, {
      winnersBracket: winners,
    });
    const tonyThirdPlace = computeManagerSeasonStats(seasonGames, tony, {
      winnersBracket: winners,
    });
    expect(mikeChamp.championship).toBe(true);
    expect(mikeChamp.runnerUp).toBe(false);
    expect(tonyThirdPlace.championship).toBe(false);
  });

  it("does not invent a champion when final round has multiple games without p", () => {
    const winners = [
      bracketGame({
        round: 3,
        match: 6,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 2,
      }),
      bracketGame({
        round: 3,
        match: 7,
        winnerRosterSlotId: 3,
        loserRosterSlotId: 4,
      }),
    ];
    expect(findChampionshipGame(winners)).toBeNull();
  });

  it("falls back to the sole max-round game when p is absent", () => {
    const winners = [
      bracketGame({
        round: 1,
        match: 1,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 2,
      }),
      bracketGame({
        round: 2,
        match: 2,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 2,
      }),
    ];
    expect(findChampionshipGame(winners)?.match).toBe(2);
  });

  it("counts league championships only from p===1 games", () => {
    const seasonMatchups = weekGames(1, [dto(1, 1, 110), dto(2, 1, 100)]);
    const winnersBracketBySeason = new Map([
      [
        "lg-1",
        [
          bracketGame({
            round: 2,
            match: 3,
            placement: 1,
            winnerRosterSlotId: 1,
            loserRosterSlotId: 2,
          }),
          bracketGame({
            round: 2,
            match: 4,
            placement: 3,
            winnerRosterSlotId: 2,
            loserRosterSlotId: 1,
          }),
        ],
      ],
    ]);
    // Tag season id on matchups
    for (const m of seasonMatchups) {
      m.leagueSeasonId = "lg-1";
    }
    const league = computeLeagueAggregateStats(seasonMatchups, { winnersBracketBySeason });
    expect(league.championshipsByManager[mike]).toBe(1);
    expect(league.championshipsByManager[tony] ?? 0).toBe(0);
    expect(league.runnerUpsByManager[tony]).toBe(1);
    expect(league.runnerUpsByManager[mike] ?? 0).toBe(0);
    expect(league.championshipSeasonsByManager[mike]).toEqual(["2024"]);
    expect(league.runnerUpSeasonsByManager[tony]).toEqual(["2024"]);
  });
});
