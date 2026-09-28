import { describe, expect, it, vi } from "vitest";
import { discoverByUsername, discoverByUserId, getLeagueSummary } from "./service";
import type { SleeperClient } from "../sleeper/client";
import { SleeperNotFoundError, SleeperUnavailableError } from "../sleeper/errors";

function createClientMock(overrides: Partial<SleeperClient> = {}): SleeperClient {
  return {
    getUser: vi.fn(),
    getNflState: vi.fn(),
    getUserLeagues: vi.fn(),
    getLeague: vi.fn(),
    ...overrides,
  } as unknown as SleeperClient;
}

const userDto = {
  user_id: "111222333",
  username: "fredkamm",
  display_name: "Fred",
  avatar: "abc",
  is_bot: false,
  metadata: null,
};

const leagueDto = {
  league_id: "999888777",
  name: "The Big Dynasty League",
  status: "in_season",
  sport: "nfl",
  season: "2026",
  season_type: "regular",
  total_rosters: 12,
  draft_id: null,
  previous_league_id: null,
  avatar: null,
  settings: { type: 2 },
  scoring_settings: null,
  roster_positions: null,
  metadata: null,
};

describe("discoverByUsername", () => {
  it("resolves a valid user with current-season leagues", async () => {
    const client = createClientMock({
      getUser: vi.fn().mockResolvedValue(userDto),
      getNflState: vi.fn().mockResolvedValue({
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 1,
        leg: 1,
        season_has_scores: true,
      }),
      getUserLeagues: vi.fn().mockResolvedValue([leagueDto]),
    });

    const result = await discoverByUsername(client, "fredkamm");
    expect(result.user.managerId).toBe("111222333");
    expect(result.user.username).toBe("fredkamm");
    expect(result.leagues).toHaveLength(1);
    expect(result.leagues[0]?.leagueType).toBe("Dynasty");
    expect(result.leagues[0]?.displayOrder).toBeNull();
    expect(result.leagues[0]?.fromAdjacentSeason).toBe(false);
    expect(client.getUserLeagues).toHaveBeenCalledWith("111222333", "2026");
  });

  it("keeps the user's Sleeper display order", async () => {
    const client = createClientMock({
      getUser: vi.fn().mockResolvedValue(userDto),
      getNflState: vi.fn().mockResolvedValue({
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 1,
        leg: 1,
        season_has_scores: true,
      }),
      getUserLeagues: vi.fn().mockResolvedValue([
        { ...leagueDto, league_id: "2", name: "Zebra", display_order: 2 },
        { ...leagueDto, league_id: "1", name: "Alpha", display_order: 1 },
      ]),
    });

    const result = await discoverByUsername(client, "fredkamm");
    expect(result.leagues.map((league) => league.name)).toEqual(["Alpha", "Zebra"]);
    expect(result.leagues.map((league) => league.displayOrder)).toEqual([1, 2]);
  });

  it("falls back to previous season when current leagues are empty", async () => {
    const client = createClientMock({
      getUser: vi.fn().mockResolvedValue(userDto),
      getNflState: vi.fn().mockResolvedValue({
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 1,
        leg: 1,
      }),
      getUserLeagues: vi
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ ...leagueDto, season: "2025", league_id: "555" }]),
    });

    const result = await discoverByUsername(client, "fredkamm");
    expect(result.leagues).toHaveLength(1);
    expect(result.leagues[0]?.fromAdjacentSeason).toBe(true);
    expect(result.notes[0]).toMatch(/previous NFL season 2025/);
  });

  it("returns empty leagues without inventing cards", async () => {
    const client = createClientMock({
      getUser: vi.fn().mockResolvedValue(userDto),
      getNflState: vi.fn().mockResolvedValue({
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 1,
        leg: 1,
      }),
      getUserLeagues: vi.fn().mockResolvedValue([]),
    });

    const result = await discoverByUserId(client, "111222333");
    expect(result.leagues).toEqual([]);
  });

  it("propagates not found", async () => {
    const client = createClientMock({
      getUser: vi
        .fn()
        .mockRejectedValue(
          new SleeperNotFoundError({ endpoint: "GET /user/{username_or_user_id}" }),
        ),
    });
    await expect(discoverByUsername(client, "nope")).rejects.toBeInstanceOf(
      SleeperNotFoundError,
    );
  });

  it("propagates unavailable Sleeper", async () => {
    const client = createClientMock({
      getUser: vi
        .fn()
        .mockRejectedValue(
          new SleeperUnavailableError({ endpoint: "GET /user/{username_or_user_id}" }),
        ),
    });
    await expect(discoverByUsername(client, "fredkamm")).rejects.toBeInstanceOf(
      SleeperUnavailableError,
    );
  });
});

describe("getLeagueSummary", () => {
  it("returns assembled_on_request history state", async () => {
    const client = createClientMock({
      getLeague: vi.fn().mockResolvedValue(leagueDto),
    });
    const result = await getLeagueSummary(client, "999888777");
    expect(result.historyImport.status).toBe("assembled_on_request");
    expect(result.league.leagueSeasonId).toBe("999888777");
  });
});
