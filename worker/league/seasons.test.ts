import { describe, expect, it, vi } from "vitest";
import {
  buildMatchupDetail,
  buildSeasonDetail,
  buildSeasonsHub,
  PLAYOFF_SAMPLE_MINIMUM,
} from "./seasons";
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
    settings: {
      start_week: 1,
      playoff_week_start: 2,
      playoff_teams: 2,
      type: 2,
    },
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
        user_id: "111111111",
        username: "mike",
        display_name: "Mike",
        avatar: "av1",
        is_owner: true,
        is_bot: false,
        metadata: { team_name: "Mike FC" },
      },
      {
        user_id: "222222222",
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
        owner_id: "111111111",
        league_id: "100",
        players: ["4046"],
        starters: ["4046"],
        reserve: null,
        taxi: null,
        keepers: null,
        co_owners: null,
        settings: null,
        metadata: null,
      },
      {
        roster_id: 2,
        owner_id: "222222222",
        league_id: "100",
        players: ["6794"],
        starters: ["6794"],
        reserve: null,
        taxi: null,
        keepers: null,
        co_owners: null,
        settings: null,
        metadata: null,
      },
    ]),
    getLeagueMatchups: vi.fn().mockImplementation(async (_id: string, week: number) => {
      if (week === 1) {
        return [
          {
            roster_id: 1,
            matchup_id: 1,
            points: 120,
            custom_points: null,
            starters: ["4046"],
            starters_points: [25.5],
            players: ["4046"],
            players_points: { "4046": 25.5 },
          },
          {
            roster_id: 2,
            matchup_id: 1,
            points: 100,
            custom_points: null,
            starters: ["6794"],
            starters_points: [18],
            players: ["6794"],
            players_points: { "6794": 18 },
          },
        ];
      }
      // Playoff week
      return [
        {
          roster_id: 1,
          matchup_id: 10,
          points: 130,
          custom_points: null,
          starters: ["4046"],
          players: ["4046"],
          players_points: { "4046": 30 },
        },
        {
          roster_id: 2,
          matchup_id: 10,
          points: 110,
          custom_points: null,
          starters: ["6794"],
          players: ["6794"],
          players_points: { "6794": 20 },
        },
      ];
    }),
    getWinnersBracket: vi.fn().mockResolvedValue([
      { r: 1, m: 1, t1: 1, t2: 2, w: 1, l: 2, p: 1 },
      { r: 1, m: 2, t1: 1, t2: 2, w: 2, l: 1, p: 3 },
    ]),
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

describe("season explorer services", () => {
  it("builds playoff history leaderboard without a season list", async () => {
    const hub = await buildSeasonsHub(createClient(), "100");
    expect(hub.playoffSampleMinimum).toBe(PLAYOFF_SAMPLE_MINIMUM);
    expect(hub.playoffLeaderboard[0]?.championships).toBe(1);
    expect(hub.playoffLeaderboard[0]?.manager.managerId).toBe("111111111");
    expect(hub).not.toHaveProperty("seasons");
  });

  it("includes current managers who have not made the playoffs", async () => {
    const client = createClient({
      getLeague: vi
        .fn()
        .mockResolvedValue(leagueDto({ league_id: "100", total_rosters: 3 })),
      getLeagueUsers: vi.fn().mockResolvedValue([
        {
          user_id: "111111111",
          username: "mike",
          display_name: "Mike",
          avatar: "av1",
          is_owner: true,
          is_bot: false,
          metadata: { team_name: "Mike FC" },
        },
        {
          user_id: "222222222",
          username: "tony",
          display_name: "Tony",
          avatar: null,
          is_owner: false,
          is_bot: false,
          metadata: { team_name: "Tony FC" },
        },
        {
          user_id: "333333333",
          username: "pat",
          display_name: "Pat",
          avatar: null,
          is_owner: false,
          is_bot: false,
          metadata: { team_name: "Pat FC" },
        },
      ]),
      getLeagueRosters: vi.fn().mockResolvedValue([
        {
          roster_id: 1,
          owner_id: "111111111",
          league_id: "100",
          players: ["4046"],
          starters: ["4046"],
          reserve: null,
          taxi: null,
          keepers: null,
          co_owners: null,
          settings: null,
          metadata: null,
        },
        {
          roster_id: 2,
          owner_id: "222222222",
          league_id: "100",
          players: ["6794"],
          starters: ["6794"],
          reserve: null,
          taxi: null,
          keepers: null,
          co_owners: null,
          settings: null,
          metadata: null,
        },
        {
          roster_id: 3,
          owner_id: "333333333",
          league_id: "100",
          players: ["1234"],
          starters: ["1234"],
          reserve: null,
          taxi: null,
          keepers: null,
          co_owners: null,
          settings: null,
          metadata: null,
        },
      ]),
    });

    const hub = await buildSeasonsHub(client, "100");
    const pat = hub.playoffLeaderboard.find(
      (row) => row.manager.managerId === "333333333",
    );
    expect(pat).toBeTruthy();
    expect(pat?.playoffGames).toBe(0);
    expect(pat?.playoffAppearances).toBe(0);
    expect(pat?.championships).toBe(0);
    expect(hub.playoffLeaderboard.at(-1)?.manager.managerId).toBe("333333333");
  });

  it("builds season detail with standings and bracket", async () => {
    const detail = await buildSeasonDetail(createClient(), "100", "2024");
    expect(detail.champion?.managerId).toBe("111111111");
    expect(detail.standings[0]?.manager.managerId).toBe("111111111");
    expect(detail.bracket.available).toBe(true);
    expect(
      detail.bracket.winnersRounds.some((round) =>
        round.games.some((g) => g.isChampionship),
      ),
    ).toBe(true);
    expect(detail.bracket.winnersRounds.flatMap((round) => round.games)).toHaveLength(1);
    expect(detail.bracket.winnersRounds[0]?.games[0]?.team1Score).toBe(130);
    expect(detail.bracket.winnersRounds[0]?.games[0]?.team2Score).toBe(110);
    expect(detail.notables.length).toBeGreaterThan(0);
    expect(detail.notables[0]?.id).toBe("highest-scorer");
    expect(detail.notables.some((item) => item.id === "top-first-half-scorer")).toBe(
      true,
    );
    expect(detail.notables.some((item) => item.id === "top-second-half-scorer")).toBe(
      false,
    );
    expect(detail.standings[0]?.medianRecord).toBeNull();
    expect(detail.standings[0]?.overallRecord).toEqual(
      detail.standings[0]?.regularSeason,
    );
  });

  it("includes median and overall records when league median is on", async () => {
    const client = createClient({
      getLeague: vi.fn().mockResolvedValue(
        leagueDto({
          league_id: "100",
          settings: {
            start_week: 1,
            playoff_week_start: 2,
            playoff_teams: 2,
            type: 2,
            league_average_match: 1,
          },
        }),
      ),
    });
    const detail = await buildSeasonDetail(client, "100", "2024");
    const mike = detail.standings.find((row) => row.manager.managerId === "111111111");
    expect(mike?.regularSeason).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(mike?.medianRecord).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(mike?.overallRecord).toEqual({ wins: 2, losses: 0, ties: 0 });
  });

  it("does not crash when bracket is missing", async () => {
    const client = createClient({
      getWinnersBracket: vi.fn().mockResolvedValue([]),
      getLosersBracket: vi.fn().mockResolvedValue([]),
    });
    const detail = await buildSeasonDetail(client, "100", "2024");
    expect(detail.bracket.available).toBe(false);
    expect(detail.champion).toBeNull();
    expect(detail.standings.length).toBe(2);
  });

  it("builds matchup detail with H2H context and player scoring", async () => {
    const detail = await buildMatchupDetail(createClient(), "100", "2024", 1, 1);
    expect(detail.home?.manager.managerId).toBe("111111111");
    expect(detail.away?.manager.managerId).toBe("222222222");
    expect(detail.winnerManagerId).toBe("111111111");
    expect(detail.h2hSeries?.games).toBeGreaterThan(0);
    expect(
      detail.homePlayers.some((p) => p.playerId === "4046" && p.points === 25.5),
    ).toBe(true);
    expect(detail.playoffSignificance.isPlayoff).toBe(false);
  });
});
