import { describe, expect, it, vi } from "vitest";
import { buildLeagueOverview } from "./overview";
import type { SleeperClient } from "../sleeper/client";

function leagueDto(overrides: { league_id: string } & Record<string, unknown>) {
  return {
    name: "Test League",
    status: "complete",
    sport: "nfl",
    season: "2024",
    season_type: "regular",
    total_rosters: 2,
    draft_id: null,
    previous_league_id: null,
    avatar: null,
    settings: { start_week: 1, playoff_week_start: 2, type: 2 },
    scoring_settings: { rec: 1 },
    roster_positions: ["QB", "RB"],
    metadata: null,
    ...overrides,
  };
}

function createClient(overrides: Partial<SleeperClient> = {}): SleeperClient {
  return {
    getLeague: vi.fn().mockResolvedValue(leagueDto({ league_id: "100" })),
    getLeagueUsers: vi.fn().mockResolvedValue([
      {
        user_id: "mike",
        username: "mike",
        display_name: "Mike",
        avatar: "av1",
        is_owner: true,
        is_bot: false,
        metadata: { team_name: "Mike FC" },
      },
      {
        user_id: "tony",
        username: "tony",
        display_name: "Tony",
        avatar: null,
        is_owner: false,
        is_bot: false,
        metadata: { team_name: "Tony FC" },
      },
    ]),
    getLeagueRosters: vi.fn().mockResolvedValue([
      {
        roster_id: 1,
        owner_id: "mike",
        league_id: "100",
        players: ["4046"],
        starters: [],
        reserve: null,
        taxi: null,
        keepers: null,
        co_owners: null,
        settings: null,
        metadata: null,
      },
      {
        roster_id: 2,
        owner_id: "tony",
        league_id: "100",
        players: ["6794"],
        starters: [],
        reserve: null,
        taxi: null,
        keepers: null,
        co_owners: null,
        settings: null,
        metadata: null,
      },
    ]),
    getLeagueMatchups: vi.fn().mockImplementation(async (_id: string, week: number) => {
      if (week !== 1) return [];
      return [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 120,
          custom_points: null,
          starters: [],
          players: [],
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 100,
          custom_points: null,
          starters: [],
          players: [],
        },
      ];
    }),
    getWinnersBracket: vi
      .fn()
      .mockResolvedValue([{ r: 1, m: 1, t1: 1, t2: 2, w: 1, l: 2, p: 1 }]),
    getLosersBracket: vi.fn().mockResolvedValue([]),
    getNflState: vi.fn().mockResolvedValue({
      week: 18,
      season: "2025",
      league_season: "2025",
      previous_season: "2024",
      season_type: "post",
      display_week: 18,
      leg: 18,
      season_has_scores: true,
    }),
    mapWithConcurrency: async <T, R>(
      items: readonly T[],
      _concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => Promise.all(items.map((item, index) => mapper(item, index))),
    ...overrides,
  } as unknown as SleeperClient;
}

describe("buildLeagueOverview", () => {
  it("builds overview with current members, matchups, and champion", async () => {
    const client = createClient();
    const result = await buildLeagueOverview(client, "100");

    expect(result.league.leagueSeasonId).toBe("100");
    expect(result.seasonsTracked).toBe(1);
    expect(result.membershipCounts.current).toBe(2);
    expect(result.membershipCounts.former).toBe(0);
    expect(result.analyticsAvailable).toBe(true);
    expect(result.latestChampion?.managerId).toBe("mike");
    expect(result.latestRunnerUp?.managerId).toBe("tony");
    expect(result.leaderboards.championships[0]?.managerId).toBe("mike");
    expect(result.leaderboards.championships[0]?.championships).toBe(1);
    expect(result.leaderboards.championships[0]?.seasons).toEqual(["2024"]);
    expect(result.leaderboards.runnerUps[0]?.managerId).toBe("tony");
    expect(result.leaderboards.runnerUps[0]?.value).toBe(1);
    expect(result.leaderboards.runnerUps[0]?.championships).toBe(0);
    expect(result.leaderboards.runnerUps[0]?.seasons).toEqual(["2024"]);
    expect(result.leaderboards.careerWins[0]?.managerId).toBe("mike");
    expect(result.leaderboards.careerWins[0]?.value).toBe(1);
    expect(result.leaderboards.careerWins[0]?.record).toEqual({
      wins: 1,
      losses: 0,
      ties: 0,
    });
    expect(result.leaderboards.careerWins[0]?.seasons).toBe(1);
    expect(result.leaderboards.playoffWins[0]?.playoffAppearances).toBe(1);
    expect(result.leagueMedianEnabled).toBe(false);
    expect(result.leaderboards.medianWins).toEqual([]);
    expect(result.leaderboards.playoffLosses.map((row) => row.managerId).sort()).toEqual(
      ["mike", "tony"].sort(),
    );
    expect(result.leaderboards.highestScores[0]?.managerId).toBe("mike");
    expect(result.leaderboards.highestScores[0]?.value).toBe(120);
    expect(result.leaderboards.seasonScoring[0]?.managerId).toBe("mike");
    expect(result.leaderboards.seasonScoring[0]?.value).toBe(120);

    const mike = result.managers.find((m) => m.managerId === "mike");
    expect(mike?.membershipStatus).toBe("current");
    expect(mike?.careerRecord).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(mike?.medianRecord).toBeNull();
    expect(mike?.championships).toBe(1);
    expect(mike?.awards).toEqual([
      { kind: "champion", count: 1, seasons: ["2024"] },
      { kind: "scoringTitle", count: 1, seasons: ["2024"] },
    ]);
    expect(result.managers.find((m) => m.managerId === "tony")?.awards).toEqual([
      { kind: "runnerUp", count: 1, seasons: ["2024"] },
    ]);
    expect(mike?.missedPlayoffs).toBe(0);
    expect(result.managers.find((m) => m.managerId === "tony")?.missedPlayoffs).toBe(0);
    expect(mike?.avatarUrl).toContain("av1");
    expect(mike?.teamName).toBe("Mike FC");
  });

  it("keeps former managers out of current counts across seasons", async () => {
    const client = createClient({
      getLeague: vi.fn().mockImplementation(async (id: string) => {
        if (id === "200") {
          return leagueDto({
            league_id: "200",
            season: "2025",
            status: "in_season",
            previous_league_id: "100",
            settings: { start_week: 1, playoff_week_start: 2, type: 2 },
          });
        }
        return leagueDto({ league_id: "100", season: "2024" });
      }),
      getLeagueUsers: vi.fn().mockImplementation(async (id: string) => {
        if (id === "200") {
          return [
            {
              user_id: "mike",
              username: "mike",
              display_name: "Mike",
              avatar: "av1",
              is_owner: true,
              is_bot: false,
              metadata: { team_name: "Mike FC" },
            },
            {
              user_id: "sam",
              username: "sam",
              display_name: "Sam",
              avatar: null,
              is_owner: false,
              is_bot: false,
              metadata: { team_name: "Sam FC" },
            },
          ];
        }
        return [
          {
            user_id: "mike",
            username: "mike",
            display_name: "Mike",
            avatar: "av1",
            is_owner: true,
            is_bot: false,
            metadata: { team_name: "Mike FC" },
          },
          {
            user_id: "tony",
            username: "tony",
            display_name: "Tony",
            avatar: null,
            is_owner: false,
            is_bot: false,
            metadata: { team_name: "Tony FC" },
          },
        ];
      }),
      getLeagueRosters: vi.fn().mockImplementation(async (id: string) => {
        if (id === "200") {
          return [
            {
              roster_id: 1,
              owner_id: "mike",
              league_id: "200",
              players: [],
              starters: [],
              reserve: null,
              taxi: null,
              keepers: null,
              co_owners: null,
              settings: null,
              metadata: null,
            },
            {
              roster_id: 2,
              owner_id: "sam",
              league_id: "200",
              players: [],
              starters: [],
              reserve: null,
              taxi: null,
              keepers: null,
              co_owners: null,
              settings: null,
              metadata: null,
            },
          ];
        }
        return [
          {
            roster_id: 1,
            owner_id: "mike",
            league_id: "100",
            players: [],
            starters: [],
            reserve: null,
            taxi: null,
            keepers: null,
            co_owners: null,
            settings: null,
            metadata: null,
          },
          {
            roster_id: 2,
            owner_id: "tony",
            league_id: "100",
            players: [],
            starters: [],
            reserve: null,
            taxi: null,
            keepers: null,
            co_owners: null,
            settings: null,
            metadata: null,
          },
        ];
      }),
      getNflState: vi.fn().mockResolvedValue({
        week: 1,
        season: "2025",
        league_season: "2025",
        previous_season: "2024",
        season_type: "regular",
        display_week: 1,
        leg: 1,
        season_has_scores: true,
      }),
    });

    const result = await buildLeagueOverview(client, "200");
    expect(result.membershipCounts.current).toBe(2);
    expect(result.membershipCounts.former).toBe(1);
    expect(result.managers.find((m) => m.managerId === "tony")?.membershipStatus).toBe(
      "former",
    );
    expect(result.managers.find((m) => m.managerId === "sam")?.membershipStatus).toBe(
      "current",
    );
    expect(result.leaderboards.careerWins.map((row) => row.managerId).sort()).toEqual(
      ["mike", "sam"].sort(),
    );
    expect(result.leaderboards.playoffWins.map((row) => row.managerId).sort()).toEqual(
      ["mike", "sam"].sort(),
    );
    expect(result.leaderboards.careerWins.some((row) => row.managerId === "tony")).toBe(
      false,
    );
  });

  it("counts regular-season median wins only in seasons with league average match", async () => {
    const client = createClient({
      getLeague: vi.fn().mockImplementation(async (id: string) => {
        if (id === "200") {
          return leagueDto({
            league_id: "200",
            season: "2025",
            previous_league_id: "100",
            settings: {
              start_week: 1,
              playoff_week_start: 2,
              type: 2,
              league_average_match: 1,
            },
          });
        }
        return leagueDto({
          league_id: "100",
          season: "2024",
          settings: {
            start_week: 1,
            playoff_week_start: 2,
            type: 2,
            league_average_match: 1,
          },
        });
      }),
      getLeagueMatchups: vi.fn().mockImplementation(async (id: string, week: number) => {
        if (id === "200" || week !== 1) return [];
        return [
          {
            roster_id: 1,
            matchup_id: 1,
            points: 120,
            custom_points: null,
            starters: [],
            players: [],
          },
          {
            roster_id: 2,
            matchup_id: 1,
            points: 100,
            custom_points: null,
            starters: [],
            players: [],
          },
        ];
      }),
    });

    const result = await buildLeagueOverview(client, "200");
    const mikeMedian = result.leaderboards.medianWins.find(
      (row) => row.managerId === "mike",
    );
    const tonyMedian = result.leaderboards.medianWins.find(
      (row) => row.managerId === "tony",
    );
    const mikeH2h = result.leaderboards.careerWins.find(
      (row) => row.managerId === "mike",
    );

    expect(result.leagueMedianEnabled).toBe(true);
    expect(mikeH2h?.seasons).toBe(2);
    expect(mikeMedian?.value).toBe(1);
    expect(mikeMedian?.record).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(mikeMedian?.seasons).toBe(1);
    expect(tonyMedian?.value).toBe(0);
    expect(tonyMedian?.seasons).toBe(1);
    expect(result.managers.find((m) => m.managerId === "mike")?.medianRecord).toEqual({
      wins: 1,
      losses: 0,
      ties: 0,
    });
    expect(result.managers.find((m) => m.managerId === "tony")?.medianRecord).toEqual({
      wins: 0,
      losses: 1,
      ties: 0,
    });
  });
});
