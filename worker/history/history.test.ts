import { describe, expect, it, vi } from "vitest";
import { assembleLeagueHistory } from "./assemble";
import { walkLeagueChain } from "./chain";
import { RequestMemo } from "./memo";
import { createMemoizedSleeper } from "./memoizedClient";
import {
  resolveMatchupWeeks,
  resolveRemainingRegularWeeks,
  resolveTransactionRounds,
} from "./weekBounds";
import { isUsablePreviousLeagueId } from "./bounds";
import { SleeperNotFoundError, SleeperUnavailableError } from "../sleeper/errors";
import type { SleeperClient } from "../sleeper/client";
import type { LeagueSeason } from "../../shared/domain/league";

function leagueDto(overrides: { league_id: string } & Record<string, unknown>) {
  return {
    name: "Test League",
    status: "complete",
    sport: "nfl",
    season: "2024",
    season_type: "regular",
    total_rosters: 12,
    draft_id: null,
    previous_league_id: null,
    avatar: null,
    settings: { start_week: 1, playoff_week_start: 15, type: 2 },
    scoring_settings: { rec: 1 },
    roster_positions: ["QB", "RB"],
    metadata: null,
    ...overrides,
  };
}

function createClient(overrides: Partial<SleeperClient> = {}): SleeperClient {
  return {
    getLeague: vi.fn(),
    getLeagueUsers: vi.fn().mockResolvedValue([]),
    getLeagueRosters: vi.fn().mockResolvedValue([]),
    getLeagueMatchups: vi.fn().mockResolvedValue([]),
    getWinnersBracket: vi.fn().mockResolvedValue([]),
    getLosersBracket: vi.fn().mockResolvedValue([]),
    getLeagueDrafts: vi.fn().mockResolvedValue([]),
    getDraft: vi.fn(),
    getDraftPicks: vi.fn().mockResolvedValue([]),
    getDraftTradedPicks: vi.fn().mockResolvedValue([]),
    getLeagueTradedPicks: vi.fn().mockResolvedValue([]),
    getLeagueTransactions: vi.fn().mockResolvedValue([]),
    getNflState: vi.fn().mockResolvedValue({
      week: 3,
      season: "2026",
      league_season: "2026",
      previous_season: "2025",
      season_type: "regular",
      display_week: 3,
      leg: 3,
    }),
    mapWithConcurrency: async <T, R>(
      items: readonly T[],
      _concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => Promise.all(items.map((item, index) => mapper(item, index))),
    ...overrides,
  } as unknown as SleeperClient;
}

describe("isUsablePreviousLeagueId", () => {
  it("rejects nullish and zero-like values", () => {
    expect(isUsablePreviousLeagueId(null)).toBe(false);
    expect(isUsablePreviousLeagueId("")).toBe(false);
    expect(isUsablePreviousLeagueId("0")).toBe(false);
    expect(isUsablePreviousLeagueId("null")).toBe(false);
    expect(isUsablePreviousLeagueId("12345")).toBe(true);
  });
});

describe("RequestMemo", () => {
  it("dedupes identical keys within one flow", async () => {
    const memo = new RequestMemo();
    const factory = vi.fn(async () => "ok");
    const [a, b] = await Promise.all([
      memo.run("league:1", factory),
      memo.run("league:1", factory),
    ]);
    expect(a).toBe("ok");
    expect(b).toBe("ok");
    expect(factory).toHaveBeenCalledTimes(1);
    expect(memo.stats().dedupedHits).toBe(1);
    expect(memo.stats().totalCalls).toBe(2);
    expect(memo.stats().uniqueKeys).toBe(1);
  });
});

describe("week bounds", () => {
  const league = {
    leagueSeasonId: "1",
    name: "L",
    season: "2026",
    status: "in_season",
    sport: "nfl",
    seasonType: "regular",
    totalRosters: 12,
    previousLeagueSeasonId: null,
    draftId: null,
    avatar: null,
    availability: { status: "available" as const },
    settings: { start_week: 1, playoff_week_start: 15 },
    scoringSettings: null,
    rosterPositions: null,
  } satisfies LeagueSeason;

  it("uses playoff start and clamps incomplete current season", () => {
    const weeks = resolveMatchupWeeks({
      league,
      nflState: {
        week: 3,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 3,
        leg: 3,
      },
      isCurrentSeason: true,
    });
    expect(weeks).toEqual([1, 2, 3]);
  });

  it("does not load current-season matchup weeks during NFL preseason", () => {
    const weeks = resolveMatchupWeeks({
      league,
      nflState: {
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "pre",
        display_week: 1,
        leg: 0,
        season_has_scores: true,
      },
      isCurrentSeason: true,
    });
    expect(weeks).toEqual([]);
  });

  it("does not resolve remaining regular weeks during NFL preseason", () => {
    const weeks = resolveRemainingRegularWeeks({
      league,
      nflState: {
        week: 1,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "pre",
        display_week: 1,
        leg: 0,
      },
      isCurrentSeason: true,
    });
    expect(weeks).toEqual([]);
  });

  it("includes playoff weeks for completed seasons", () => {
    const weeks = resolveMatchupWeeks({
      league,
      nflState: null,
      isCurrentSeason: false,
    });
    // playoff_week_start 15, playoff_teams default 6 → span 3 → weeks 1..17
    expect(weeks[0]).toBe(1);
    expect(weeks.at(-1)).toBe(17);
    expect(weeks).toContain(15);
  });

  it("resolves remaining regular weeks after NFL clamp", () => {
    const weeks = resolveRemainingRegularWeeks({
      league,
      nflState: {
        week: 3,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 3,
        leg: 3,
      },
      isCurrentSeason: true,
    });
    expect(weeks[0]).toBe(4);
    expect(weeks.at(-1)).toBe(14);
  });

  it("bounds transaction rounds", () => {
    const rounds = resolveTransactionRounds({
      league,
      nflState: {
        week: 3,
        season: "2026",
        league_season: "2026",
        previous_season: "2025",
        season_type: "regular",
        display_week: 3,
        leg: 3,
      },
      isCurrentSeason: true,
    });
    expect(rounds[0]).toBe(1);
    expect(rounds.at(-1)).toBe(3);
  });
});

describe("walkLeagueChain", () => {
  it("assembles a one-season league", async () => {
    const client = createClient({
      getLeague: vi
        .fn()
        .mockResolvedValue(leagueDto({ league_id: "100", season: "2026" })),
    });
    const memo = new RequestMemo();
    const result = await walkLeagueChain(createMemoizedSleeper(client, memo), "100");
    expect(result.seasonsNewestFirst).toHaveLength(1);
    expect(result.chainStoppedReason).toBe("single_season");
    expect(result.partialData).toBe(false);
  });

  it("walks a multi-season dynasty chain chronologically via assemble", async () => {
    const client = createClient({
      getLeague: vi.fn(async (id: string) => {
        if (id === "300") {
          return leagueDto({
            league_id: "300",
            season: "2026",
            name: "Dynasty 2026",
            previous_league_id: "200",
            status: "in_season",
          });
        }
        if (id === "200") {
          return leagueDto({
            league_id: "200",
            season: "2025",
            name: "Dynasty 2025",
            previous_league_id: "100",
            total_rosters: 10,
          });
        }
        return leagueDto({
          league_id: "100",
          season: "2024",
          name: "Old Name",
          previous_league_id: null,
          total_rosters: 10,
        });
      }),
    });

    const history = await assembleLeagueHistory(client, "300", {
      groups: ["leagueIdentityData", "settingsHistoryData"],
    });
    expect(history.seasons.map((s) => s.season)).toEqual(["2024", "2025", "2026"]);
    expect(history.seasons.at(-1)?.role).toBe("requested");
    expect(history.warnings.some((w) => w.includes("renamed"))).toBe(true);
    expect(history.warnings.some((w) => w.includes("Roster count changed"))).toBe(true);
    expect(history.requestSummary.uniqueKeys).toBeGreaterThanOrEqual(3);
  });

  it("detects cycles safely", async () => {
    const client = createClient({
      getLeague: vi.fn(async (id: string) => {
        if (id === "1") {
          return leagueDto({ league_id: "1", season: "2026", previous_league_id: "2" });
        }
        return leagueDto({ league_id: "2", season: "2025", previous_league_id: "1" });
      }),
    });
    const history = await assembleLeagueHistory(client, "1", {
      groups: ["leagueIdentityData"],
    });
    expect(history.partialData).toBe(true);
    expect(history.chainStoppedReason).toBe("cycle");
    expect(history.seasons.length).toBe(2);
  });

  it("keeps newer seasons when an older previous league breaks", async () => {
    const client = createClient({
      getLeague: vi.fn(async (id: string) => {
        if (id === "2") {
          return leagueDto({ league_id: "2", season: "2026", previous_league_id: "999" });
        }
        throw new SleeperNotFoundError({ endpoint: "GET /league/{league_id}" });
      }),
    });
    const history = await assembleLeagueHistory(client, "2", {
      groups: ["leagueIdentityData"],
    });
    expect(history.seasons).toHaveLength(1);
    expect(history.partialData).toBe(true);
    expect(history.chainStoppedReason).toBe("previous_unavailable");
  });

  it("treats tip failure as critical", async () => {
    const client = createClient({
      getLeague: vi
        .fn()
        .mockRejectedValue(
          new SleeperUnavailableError({ endpoint: "GET /league/{league_id}" }),
        ),
    });
    await expect(
      assembleLeagueHistory(client, "999", { groups: ["leagueIdentityData"] }),
    ).rejects.toBeInstanceOf(SleeperUnavailableError);
  });

  it("dedupes repeated getLeague within one assembly when groups re-read identity", async () => {
    const getLeague = vi.fn(async () =>
      leagueDto({ league_id: "55", season: "2026", previous_league_id: null }),
    );
    const client = createClient({ getLeague });
    const history = await assembleLeagueHistory(client, "55", {
      groups: ["leagueIdentityData", "leagueMemberData"],
    });
    expect(getLeague).toHaveBeenCalledTimes(1);
    expect(history.requestSummary.dedupedHits).toBeGreaterThanOrEqual(0);
    expect(history.seasons[0]?.memberCount).toBe(0);
  });

  it("records partial group failure without dropping the season", async () => {
    const client = createClient({
      getLeague: vi
        .fn()
        .mockResolvedValue(leagueDto({ league_id: "77", season: "2026" })),
      getLeagueUsers: vi
        .fn()
        .mockRejectedValue(new SleeperUnavailableError({ endpoint: "users" })),
    });
    const history = await assembleLeagueHistory(client, "77", {
      groups: ["leagueIdentityData", "leagueMemberData"],
    });
    expect(history.seasons).toHaveLength(1);
    expect(history.partialData).toBe(true);
    expect(history.warnings.some((w) => w.includes("leagueMemberData"))).toBe(true);
  });
});
