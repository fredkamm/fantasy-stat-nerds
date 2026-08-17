import { afterEach, describe, expect, it, vi } from "vitest";
import { buildManagerProfile, ManagerNotInLeagueError } from "./managerProfile";
import { clearPlayerCatalogCache } from "../sleeper/playerCatalog";
import type { SleeperClient } from "../sleeper/client";

afterEach(() => {
  clearPlayerCatalogCache();
});

function leagueDto(
  overrides: { league_id: string } & Record<string, unknown>,
) {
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
        players: ["4046", "6794"],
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
        players: ["421"],
        starters: ["421"],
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
          players: ["4046", "6794"],
          players_points: { "4046": 10, "6794": 30 },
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
    getWinnersBracket: vi.fn().mockResolvedValue([
      { r: 1, m: 1, t1: 1, t2: 2, w: 1, l: 2, p: 1 },
    ]),
    getLosersBracket: vi.fn().mockResolvedValue([]),
    getNflPlayers: vi.fn().mockResolvedValue({
      "4046": {
        player_id: "4046",
        first_name: "Justin",
        last_name: "Jefferson",
        full_name: "Justin Jefferson",
        position: "WR",
        team: "MIN",
        status: "Active",
        active: true,
        number: 18,
        fantasy_positions: ["WR"],
      },
      "6794": {
        player_id: "6794",
        first_name: "Ja'Marr",
        last_name: "Chase",
        full_name: "Ja'Marr Chase",
        position: "WR",
        team: "CIN",
        status: "Active",
        active: true,
        number: 1,
        fantasy_positions: ["WR"],
      },
    }),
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
    getLeagueDrafts: vi.fn().mockResolvedValue([]),
    getDraftPicks: vi.fn().mockResolvedValue([]),
    getDraftTradedPicks: vi.fn().mockResolvedValue([]),
    getLeagueTradedPicks: vi.fn().mockResolvedValue([]),
    mapWithConcurrency: async <T, R>(
      items: readonly T[],
      _concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => Promise.all(items.map((item, index) => mapper(item, index))),
    ...overrides,
  } as unknown as SleeperClient;
}

describe("buildManagerProfile", () => {
  it("builds league-scoped profile with roster and career for a current member", async () => {
    const result = await buildManagerProfile(createClient(), "100", "111111111");
    expect(result.managerId).toBe("111111111");
    expect(result.membershipStatus).toBe("current");
    expect(result.championships).toBe(1);
    expect(result.awards).toEqual([
      { kind: "champion", count: 1, seasons: ["2024"] },
      { kind: "scoringTitle", count: 1, seasons: ["2024"] },
    ]);
    expect(result.career.wins).toBe(1);
    expect(result.career.regularSeason).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(result.career.medianRecord).toBeNull();
    expect(result.career.championships).toBe(1);
    expect(result.career.runnerUpFinishes).toBe(0);
    expect(result.seasonHistory[0]?.championship).toBe(true);
    expect(result.seasonHistory[0]?.finish).toBe(1);
    expect(result.seasonHistory[0]?.medianRecord).toBeNull();
    expect(result.seasonHistory[0]?.overallRecord).toEqual(result.seasonHistory[0]?.record);
    expect(result.currentRoster?.players).toHaveLength(2);
    expect(result.currentRoster?.players.find((p) => p.playerId === "6794")?.points).toBe(
      30,
    );
    expect(result.currentRoster?.players.find((p) => p.playerId === "4046")?.points).toBe(
      10,
    );
    expect(result.currentRoster?.players.find((p) => p.playerId === "4046")?.slot).toBe(
      "starter",
    );
    expect(result.currentRoster?.players.find((p) => p.playerId === "4046")?.fullName).toBe(
      "Justin Jefferson",
    );
    expect(result.currentRoster?.positions).toEqual(["QB", "RB"]);
    expect(result.currentRoster?.positions.includes("K")).toBe(false);
    expect(result.h2hPreview.mostPlayed[0]?.managerBId).toBe("222222222");
    expect(result.mostRosteredPlayers.length).toBeGreaterThan(0);
    expect(result.mostRosteredPlayers.every((p) => p.seasonCount === 1)).toBe(true);
    expect(result.mostRosteredPlayers.map((p) => p.playerId).sort()).toEqual(
      ["4046", "6794"].sort(),
    );
    expect(result.firstRoundDrafts).toEqual([]);
  });

  it("includes median and overall records on seasons when league median is on", async () => {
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
    const result = await buildManagerProfile(client, "100", "111111111");
    expect(result.seasonHistory[0]?.record).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(result.seasonHistory[0]?.medianRecord).toEqual({ wins: 1, losses: 0, ties: 0 });
    expect(result.seasonHistory[0]?.overallRecord).toEqual({ wins: 2, losses: 0, ties: 0 });
    expect(result.career.medianRecord).toEqual({ wins: 1, losses: 0, ties: 0 });
  });

  it("does not fabricate a roster for alumni", async () => {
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
              user_id: "111111111",
              username: "mike",
              display_name: "Mike",
              avatar: "av1",
              is_owner: true,
              is_bot: false,
              metadata: { team_name: "Mike FC" },
            },
            {
              user_id: "333333333",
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
        ];
      }),
      getLeagueRosters: vi.fn().mockImplementation(async (id: string) => {
        if (id === "200") {
          return [
            {
              roster_id: 1,
              owner_id: "111111111",
              league_id: "200",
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
              owner_id: "333333333",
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
            players: ["421"],
            starters: ["421"],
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

    const tony = await buildManagerProfile(client, "200", "222222222");
    expect(tony.membershipStatus).toBe("former");
    expect(tony.currentRoster).toBeNull();
    expect(tony.career.wins).toBeGreaterThanOrEqual(0);
  });

  it("lists playoff rivals with playoff W-L, not the full series", async () => {
    const client = createClient({
      getLeagueMatchups: vi.fn().mockImplementation(async (_id: string, week: number) => {
        if (week === 1) {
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
        }
        if (week === 2) {
          return [
            {
              roster_id: 1,
              matchup_id: 1,
              points: 90,
              custom_points: null,
              starters: [],
              players: [],
            },
            {
              roster_id: 2,
              matchup_id: 1,
              points: 110,
              custom_points: null,
              starters: [],
              players: [],
            },
          ];
        }
        return [];
      }),
    });

    const result = await buildManagerProfile(client, "100", "111111111");
    expect(result.h2hPreview.mostPlayed[0]).toMatchObject({
      managerBId: "222222222",
      games: 1,
      winsForA: 1,
      winsForB: 0,
    });
    expect(result.h2hPreview.playoffOpponents[0]).toMatchObject({
      managerBId: "222222222",
      games: 1,
      winsForA: 0,
      winsForB: 1,
    });
  });

  it("keeps Best on the same regular-season series as most played", async () => {
    const client = createClient({
      getLeague: vi.fn().mockResolvedValue(
        leagueDto({
          league_id: "100",
          settings: { start_week: 1, playoff_week_start: 5, type: 2 },
        }),
      ),
      getLeagueMatchups: vi.fn().mockImplementation(async (_id: string, week: number) => {
        if (week > 6) return [];
        const mikeWins = week <= 4;
        return [
          {
            roster_id: 1,
            matchup_id: 1,
            points: mikeWins ? 120 : 90,
            custom_points: null,
            starters: [],
            players: [],
          },
          {
            roster_id: 2,
            matchup_id: 1,
            points: mikeWins ? 100 : 110,
            custom_points: null,
            starters: [],
            players: [],
          },
        ];
      }),
    });

    const result = await buildManagerProfile(client, "100", "111111111");
    const vsTony = {
      managerBId: "222222222",
      games: 4,
      winsForA: 4,
      winsForB: 0,
    };
    expect(result.h2hPreview.mostPlayed[0]).toMatchObject(vsTony);
    expect(result.h2hPreview.bestRecord).toMatchObject(vsTony);
    expect(result.h2hPreview.playoffOpponents[0]).toMatchObject({
      managerBId: "222222222",
      games: 2,
      winsForA: 0,
      winsForB: 2,
    });
  });

  it("rejects managers not in this league history", async () => {
    await expect(
      buildManagerProfile(createClient(), "100", "999999999"),
    ).rejects.toBeInstanceOf(ManagerNotInLeagueError);
  });

  it("lists first-round picks and empty 1st-round drafts for the manager", async () => {
    const client = createClient({
      getLeagueDrafts: vi.fn().mockResolvedValue([
        {
          draft_id: "d-rookie",
          league_id: "100",
          season: "2024",
          season_type: "regular",
          status: "complete",
          type: "linear",
          sport: "nfl",
          start_time: 1000,
          settings: null,
          metadata: null,
          draft_order: { "111111111": 1, "222222222": 2 },
          slot_to_roster_id: { "1": 1, "2": 2 },
        },
      ]),
      getDraftPicks: vi.fn().mockResolvedValue([
        {
          draft_id: "d-rookie",
          pick_no: 1,
          round: 1,
          draft_slot: 1,
          roster_id: 1,
          player_id: "4046",
          picked_by: "111111111",
          is_keeper: false,
          metadata: { first_name: "Justin", last_name: "Jefferson", position: "WR" },
        },
        {
          draft_id: "d-rookie",
          pick_no: 5,
          round: 1,
          draft_slot: 5,
          roster_id: 1,
          player_id: "6794",
          picked_by: "111111111",
          is_keeper: false,
          metadata: { first_name: "Ja'Marr", last_name: "Chase", position: "WR" },
        },
        {
          draft_id: "d-rookie",
          pick_no: 2,
          round: 1,
          draft_slot: 2,
          roster_id: 2,
          player_id: "421",
          picked_by: "222222222",
          is_keeper: false,
          metadata: { first_name: "Tony", last_name: "Pick", position: "RB" },
        },
      ]),
    });

    const mike = await buildManagerProfile(client, "100", "111111111");
    expect(mike.firstRoundDrafts).toHaveLength(1);
    expect(mike.firstRoundDrafts[0]?.picks.map((p) => p.draftSlot)).toEqual([1, 5]);
    expect(mike.firstRoundDrafts[0]?.picks[0]?.fullName).toBe("Justin Jefferson");

    const tony = await buildManagerProfile(client, "100", "222222222");
    expect(tony.firstRoundDrafts[0]?.picks).toHaveLength(1);
    expect(tony.firstRoundDrafts[0]?.picks[0]?.draftSlot).toBe(2);
  });
});
