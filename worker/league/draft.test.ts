import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { buildDraftsHub } from "./draft";
import type { SleeperClient } from "../sleeper/client";
import { clearPlayerCatalogCache } from "../sleeper/playerCatalog";

function leagueDto(overrides: { league_id: string } & Record<string, unknown>) {
  return {
    name: "Test League",
    status: "complete",
    sport: "nfl",
    season: "2024",
    season_type: "regular",
    total_rosters: 2,
    draft_id: "d-snake",
    previous_league_id: null,
    avatar: null,
    settings: {
      start_week: 1,
      playoff_week_start: 15,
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
    getLeagueDrafts: vi.fn().mockResolvedValue([
      {
        draft_id: "d-snake",
        league_id: "100",
        season: "2024",
        season_type: "regular",
        status: "complete",
        type: "snake",
        sport: "nfl",
        start_time: 1000,
        settings: null,
        metadata: null,
        draft_order: { "111111111": 1, "222222222": 2 },
        slot_to_roster_id: { "1": 1, "2": 2 },
      },
      {
        draft_id: "d-rookie",
        league_id: "100",
        season: "2024",
        season_type: "regular",
        status: "complete",
        type: "linear",
        sport: "nfl",
        start_time: 2000,
        settings: null,
        metadata: { name: "Rookie" },
        draft_order: null,
        slot_to_roster_id: null,
      },
    ]),
    getDraft: vi.fn().mockResolvedValue({
      draft_id: "d-snake",
      league_id: "100",
      season: "2024",
      status: "complete",
      type: "snake",
    }),
    getDraftPicks: vi.fn().mockImplementation(async (draftId: string) => {
      if (draftId === "d-rookie") {
        return [
          {
            draft_id: "d-rookie",
            pick_no: 1,
            round: 1,
            draft_slot: 1,
            roster_id: 1,
            player_id: "4046",
            picked_by: "111111111",
            is_keeper: false,
            metadata: {
              first_name: "Patrick",
              last_name: "Mahomes",
              position: "QB",
            },
          },
        ];
      }
      return [
        {
          draft_id: "d-snake",
          pick_no: 1,
          round: 1,
          draft_slot: 1,
          roster_id: 1,
          player_id: "6794",
          picked_by: "111111111",
          is_keeper: false,
          metadata: {
            first_name: "Justin",
            last_name: "Jefferson",
            position: "WR",
          },
        },
        {
          draft_id: "d-snake",
          pick_no: 2,
          round: 1,
          draft_slot: 2,
          roster_id: 2,
          player_id: "4046",
          picked_by: "222222222",
          is_keeper: true,
          metadata: {
            first_name: "Patrick",
            last_name: "Mahomes",
            position: "QB",
          },
        },
      ];
    }),
    getDraftTradedPicks: vi.fn().mockResolvedValue([]),
    getLeagueTradedPicks: vi.fn().mockResolvedValue([
      {
        season: "2026",
        round: 1,
        roster_id: 1,
        owner_id: 2,
        previous_owner_id: 1,
        draft_id: null,
      },
      {
        season: "2026",
        round: 2,
        roster_id: 2,
        owner_id: 1,
        previous_owner_id: 9,
        draft_id: null,
      },
    ]),
    getNflPlayers: vi.fn().mockResolvedValue({
      "4046": {
        player_id: "4046",
        first_name: "Patrick",
        last_name: "Mahomes",
        full_name: "Patrick Mahomes",
        position: "QB",
        team: "KC",
        status: "Active",
        active: true,
        fantasy_positions: ["QB"],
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
    mapWithConcurrency: async <T, R>(
      items: readonly T[],
      _concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => Promise.all(items.map((item, index) => mapper(item, index))),
    ...overrides,
  } as unknown as SleeperClient;
}

beforeEach(() => {
  clearPlayerCatalogCache();
});

afterEach(() => {
  clearPlayerCatalogCache();
});

describe("draft hub service", () => {
  it("skips future pick lineage until that feature is enabled", async () => {
    const client = createClient();
    const hub = await buildDraftsHub(client, "100");
    expect(hub.futurePickLineage).toEqual([]);
    expect(hub.managerDraftHistory.length).toBeGreaterThan(0);
    expect(client.getDraftTradedPicks).not.toHaveBeenCalled();
    expect(client.getLeagueTradedPicks).not.toHaveBeenCalled();
  });

  it("builds manager history and future pick lineage without boards", async () => {
    const hub = await buildDraftsHub(createClient(), "100", { includeLineage: true });
    expect(hub).not.toHaveProperty("seasons");
    expect(hub).not.toHaveProperty("repeatDraftedPlayers");

    expect(hub.managerDraftHistory.length).toBeGreaterThan(0);
    const mike = hub.managerDraftHistory.find((m) => m.manager.managerId === "111111111");
    expect(mike?.seasonsInLeague).toBeGreaterThan(0);
    expect(mike?.firstRoundDrafts.length).toBeGreaterThan(0);
    expect(mike?.firstRoundDrafts.some((draft) => draft.picks.length > 0)).toBe(true);

    const future = hub.futurePickLineage.find(
      (l) => l.season === "2026" && l.round === 1,
    );
    expect(future?.unresolved).toBe(false);
    expect(future?.selectedPlayer).toBeNull();
    expect(future?.transfers.length).toBe(1);

    const incomplete = hub.futurePickLineage.find(
      (l) => l.season === "2026" && l.round === 2,
    );
    expect(incomplete?.unresolved).toBe(true);
  });
});
