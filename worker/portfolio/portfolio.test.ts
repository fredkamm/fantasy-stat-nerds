import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCurrentPortfolio } from "./service";
import { buildUserPortfolio } from "../normalize/portfolio";
import { normalizeRosters } from "../normalize/roster";
import type { SleeperClient } from "../sleeper/client";
import { clearPlayerCatalogCache } from "../sleeper/playerCatalog";
import { mapWithConcurrency } from "../sleeper/concurrency";
import type { SleeperRoster } from "../sleeper/schemas/league";

afterEach(() => {
  clearPlayerCatalogCache();
});

const userDto = {
  user_id: "111222333",
  username: "fredkamm",
  display_name: "Fred",
  avatar: "abc",
  is_bot: false,
  metadata: null,
};

const nflState = {
  week: 1,
  season: "2026",
  league_season: "2026",
  previous_season: "2025",
  season_type: "regular",
  display_week: 1,
  leg: 1,
  season_has_scores: true,
};

function leagueDto(id: string, name: string) {
  return {
    league_id: id,
    name,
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
}

function roster(
  overrides: Partial<SleeperRoster> & Pick<SleeperRoster, "roster_id">,
): SleeperRoster {
  return {
    owner_id: null,
    league_id: null,
    players: null,
    starters: null,
    reserve: null,
    taxi: null,
    keepers: null,
    co_owners: null,
    settings: null,
    metadata: null,
    ...overrides,
  };
}

function createClientMock(overrides: Partial<SleeperClient> = {}): SleeperClient {
  return {
    getUser: vi.fn().mockResolvedValue(userDto),
    getNflState: vi.fn().mockResolvedValue(nflState),
    getUserLeagues: vi.fn().mockResolvedValue([]),
    getLeagueRosters: vi.fn().mockResolvedValue([]),
    getNflPlayers: vi.fn().mockResolvedValue({}),
    mapWithConcurrency: <T, R>(
      items: readonly T[],
      concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => mapWithConcurrency(items, concurrency, mapper),
    ...overrides,
  } as unknown as SleeperClient;
}

const playersMap = {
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
};

describe("buildUserPortfolio", () => {
  it("counts one share per league and dedupes within a league", () => {
    const rosters = [
      ...normalizeRosters(
        [roster({ roster_id: 1, owner_id: "u1", players: ["4046", "4046", "6794"] })],
        { leagueSeasonId: "lg-a", season: "2026" },
      ),
      ...normalizeRosters([roster({ roster_id: 1, owner_id: "u1", players: ["4046"] })], {
        leagueSeasonId: "lg-b",
        season: "2026",
      }),
    ];
    const portfolio = buildUserPortfolio({
      managerId: "u1",
      rosters,
      leaguesInScope: 7,
    });
    const jj = portfolio.shares.find((s) => s.playerId === "4046");
    expect(jj?.shareCount).toBe(2);
    expect(jj?.portfolioPercentage).toBeCloseTo(2 / 7, 10);
    expect(jj?.leagueSeasonIds).toEqual(["lg-a", "lg-b"]);
  });

  it("ignores other managers and empty owned set", () => {
    const rosters = normalizeRosters(
      [roster({ roster_id: 1, owner_id: "other", players: ["4046"] })],
      { leagueSeasonId: "lg-a", season: "2026" },
    );
    const portfolio = buildUserPortfolio({
      managerId: "u1",
      rosters,
      leaguesInScope: 1,
    });
    expect(portfolio.shares).toEqual([]);
    expect(portfolio.availability.status).toBe("partial");
  });
});

describe("buildCurrentPortfolio", () => {
  it("handles one league", async () => {
    const client = createClientMock({
      getUserLeagues: vi.fn().mockResolvedValue([leagueDto("111", "League A")]),
      getLeagueRosters: vi
        .fn()
        .mockResolvedValue([
          roster({ roster_id: 1, owner_id: "111222333", players: ["4046"] }),
        ]),
      getNflPlayers: vi.fn().mockResolvedValue(playersMap),
    });

    const result = await buildCurrentPortfolio(client, "111222333");
    expect(result.scope).toBe("current_rosters");
    expect(result.coverage.leaguesDiscovered).toBe(1);
    expect(result.coverage.disclosure).toBeNull();
    expect(result.summary.uniquePlayers).toBe(1);
    expect(result.shares[0]?.fullName).toBe("Justin Jefferson");
    expect(result.shares[0]?.shareCount).toBe(1);
    expect(result.shares[0]?.leagues[0]?.leagueSeasonId).toBe("111");
    expect(client.getNflPlayers).toHaveBeenCalledTimes(1);
  });

  it("aggregates duplicate players across many leagues", async () => {
    const leagues = [leagueDto("111", "A"), leagueDto("222", "B"), leagueDto("333", "C")];
    const client = createClientMock({
      getUserLeagues: vi.fn().mockResolvedValue(leagues),
      getLeagueRosters: vi.fn().mockImplementation(async (leagueId: string) => {
        if (leagueId === "333") {
          return [roster({ roster_id: 1, owner_id: "111222333", players: ["6794"] })];
        }
        return [roster({ roster_id: 1, owner_id: "111222333", players: ["4046"] })];
      }),
      getNflPlayers: vi.fn().mockResolvedValue(playersMap),
    });

    const result = await buildCurrentPortfolio(client, "111222333");
    expect(result.coverage.leaguesDiscovered).toBe(3);
    const jj = result.shares.find((s) => s.playerId === "4046");
    expect(jj?.shareCount).toBe(2);
    expect(jj?.portfolioPercentage).toBeCloseTo(2 / 3, 10);
    expect(jj?.leagues.map((l) => l.name)).toEqual(["A", "B"]);
  });

  it("handles no roster for the user in one league", async () => {
    const client = createClientMock({
      getUserLeagues: vi
        .fn()
        .mockResolvedValue([leagueDto("111", "A"), leagueDto("222", "B")]),
      getLeagueRosters: vi.fn().mockImplementation(async (leagueId: string) => {
        if (leagueId === "111") {
          return [roster({ roster_id: 1, owner_id: "someone-else", players: ["4046"] })];
        }
        return [roster({ roster_id: 1, owner_id: "111222333", players: ["4046"] })];
      }),
      getNflPlayers: vi.fn().mockResolvedValue(playersMap),
    });

    const result = await buildCurrentPortfolio(client, "111222333");
    expect(result.summary.leaguesWithRoster).toBe(1);
    expect(result.shares[0]?.shareCount).toBe(1);
  });

  it("marks missing player metadata without inventing names", async () => {
    const client = createClientMock({
      getUserLeagues: vi.fn().mockResolvedValue([leagueDto("111", "A")]),
      getLeagueRosters: vi
        .fn()
        .mockResolvedValue([
          roster({ roster_id: 1, owner_id: "111222333", players: ["9999"] }),
        ]),
      getNflPlayers: vi.fn().mockResolvedValue(playersMap),
    });

    const result = await buildCurrentPortfolio(client, "111222333");
    expect(result.shares[0]?.playerId).toBe("9999");
    expect(result.shares[0]?.fullName).toBeNull();
    expect(result.shares[0]?.metadataMissing).toBe(true);
  });

  it("discloses partial league failure and does not treat missing as zero ownership", async () => {
    const client = createClientMock({
      getUserLeagues: vi
        .fn()
        .mockResolvedValue([
          leagueDto("111", "A"),
          leagueDto("222", "B"),
          leagueDto("333", "C"),
        ]),
      getLeagueRosters: vi.fn().mockImplementation(async (leagueId: string) => {
        if (leagueId === "222") throw new Error("boom");
        return [roster({ roster_id: 1, owner_id: "111222333", players: ["4046"] })];
      }),
      getNflPlayers: vi.fn().mockResolvedValue(playersMap),
    });

    const result = await buildCurrentPortfolio(client, "111222333");
    expect(result.coverage.leaguesLoaded).toBe(2);
    expect(result.coverage.leaguesFailed).toBe(1);
    expect(result.coverage.failedLeagueIds).toEqual(["222"]);
    expect(result.coverage.disclosure).toBe("Portfolio based on 2 of 3 leagues.");
    // Percentage uses discovered count (3), not only loaded — missing league is not "zero shares"
    expect(result.shares[0]?.shareCount).toBe(2);
    expect(result.shares[0]?.portfolioPercentage).toBeCloseTo(2 / 3, 10);
  });

  it("reuses player catalog cache across portfolio builds", async () => {
    const getNflPlayers = vi.fn().mockResolvedValue(playersMap);
    const client = createClientMock({
      getUserLeagues: vi.fn().mockResolvedValue([leagueDto("111", "A")]),
      getLeagueRosters: vi
        .fn()
        .mockResolvedValue([
          roster({ roster_id: 1, owner_id: "111222333", players: ["4046"] }),
        ]),
      getNflPlayers,
    });

    await buildCurrentPortfolio(client, "111222333");
    await buildCurrentPortfolio(client, "111222333");
    expect(getNflPlayers).toHaveBeenCalledTimes(1);
  });
});
