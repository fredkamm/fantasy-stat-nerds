import { describe, expect, it, vi } from "vitest";
import { mapWithConcurrency } from "../sleeper/concurrency";
import type { SleeperClient } from "../sleeper/client";
import { enrichLeaguesWithParticipation } from "./participation";
import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import { normalizeRosters } from "../normalize/roster";
import type { SleeperRoster } from "../sleeper/schemas/league";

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

function card(
  overrides: Partial<DiscoveryLeagueCard> & Pick<DiscoveryLeagueCard, "leagueSeasonId">,
): DiscoveryLeagueCard {
  return {
    name: "League",
    season: "2026",
    status: "in_season",
    sport: "nfl",
    totalRosters: 12,
    avatar: null,
    avatarUrl: null,
    leagueType: "Dynasty",
    previousLeagueSeasonId: null,
    displayOrder: null,
    fromAdjacentSeason: false,
    seasonsParticipated: null,
    leagueAgeYears: null,
    championships: null,
    runnerUpFinishes: null,
    participationSeasons: null,
    receptionScoring: null,
    isSuperflex: null,
    isTePremium: null,
    wins: null,
    losses: null,
    ties: null,
    pointsFor: null,
    seed: null,
    ...overrides,
  };
}

function createClient(overrides: Partial<SleeperClient> = {}): SleeperClient {
  return {
    mapWithConcurrency: <T, R>(
      items: readonly T[],
      concurrency: number,
      mapper: (item: T, index: number) => Promise<R>,
    ) => mapWithConcurrency(items, concurrency, mapper),
    getLeague: vi.fn(),
    getLeagueRosters: vi.fn(),
    getWinnersBracket: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as SleeperClient;
}

describe("enrichLeaguesWithParticipation", () => {
  it("counts tip season from preloaded rosters when there is no previous league", async () => {
    const tipId = "111";
    const tipRosters = normalizeRosters(
      [roster({ roster_id: 1, owner_id: "user-1", players: ["4046"] })],
      { leagueSeasonId: tipId, season: "2026" },
    );
    const client = createClient();
    const leagues = await enrichLeaguesWithParticipation(
      client,
      "user-1",
      [card({ leagueSeasonId: tipId })],
      new Map([[tipId, tipRosters]]),
    );
    expect(leagues[0]?.seasonsParticipated).toBe(1);
    expect(leagues[0]?.leagueAgeYears).toBe(1);
    expect(leagues[0]?.championships).toBe(0);
    expect(leagues[0]?.runnerUpFinishes).toBe(0);
    expect(leagues[0]?.participationSeasons).toEqual(["2026"]);
    expect(client.getLeague).not.toHaveBeenCalled();
  });

  it("walks previous seasons and counts membership across the chain", async () => {
    const tipId = "2026001";
    const prevId = "2025001";
    const tipRosters = normalizeRosters(
      [roster({ roster_id: 1, owner_id: "user-1", players: ["4046"] })],
      { leagueSeasonId: tipId, season: "2026" },
    );
    const client = createClient({
      getLeague: vi.fn().mockResolvedValue({
        league_id: prevId,
        name: "Older",
        status: "complete",
        sport: "nfl",
        season: "2025",
        season_type: "regular",
        total_rosters: 12,
        draft_id: null,
        previous_league_id: null,
        avatar: null,
        settings: { type: 2 },
        scoring_settings: null,
        roster_positions: null,
        metadata: null,
      }),
      getLeagueRosters: vi
        .fn()
        .mockResolvedValue([
          roster({ roster_id: 1, owner_id: "user-1", players: ["4046"] }),
        ]),
    });

    const leagues = await enrichLeaguesWithParticipation(
      client,
      "user-1",
      [card({ leagueSeasonId: tipId, previousLeagueSeasonId: prevId })],
      new Map([[tipId, tipRosters]]),
    );

    expect(leagues[0]?.seasonsParticipated).toBe(2);
    expect(leagues[0]?.leagueAgeYears).toBe(2);
    expect(leagues[0]?.championships).toBe(0);
    expect(leagues[0]?.runnerUpFinishes).toBe(0);
    expect(leagues[0]?.participationSeasons).toEqual(["2025", "2026"]);
    expect(vi.mocked(client.getLeague).mock.calls[0]?.[0]).toBe(prevId);
    expect(vi.mocked(client.getLeagueRosters).mock.calls[0]?.[0]).toBe(prevId);
  });

  it("does not count seasons where the manager had no roster", async () => {
    const tipId = "2026001";
    const prevId = "2025001";
    const tipRosters = normalizeRosters(
      [roster({ roster_id: 1, owner_id: "user-1", players: ["4046"] })],
      { leagueSeasonId: tipId, season: "2026" },
    );
    const client = createClient({
      getLeague: vi.fn().mockResolvedValue({
        league_id: prevId,
        name: "Older",
        status: "complete",
        sport: "nfl",
        season: "2025",
        season_type: "regular",
        total_rosters: 12,
        draft_id: null,
        previous_league_id: null,
        avatar: null,
        settings: { type: 2 },
        scoring_settings: null,
        roster_positions: null,
        metadata: null,
      }),
      getLeagueRosters: vi
        .fn()
        .mockResolvedValue([
          roster({ roster_id: 1, owner_id: "someone-else", players: ["4046"] }),
        ]),
    });

    const leagues = await enrichLeaguesWithParticipation(
      client,
      "user-1",
      [card({ leagueSeasonId: tipId, previousLeagueSeasonId: prevId })],
      new Map([[tipId, tipRosters]]),
    );

    expect(leagues[0]?.seasonsParticipated).toBe(1);
    expect(leagues[0]?.leagueAgeYears).toBe(2);
    expect(leagues[0]?.championships).toBe(0);
    expect(leagues[0]?.runnerUpFinishes).toBe(0);
    expect(leagues[0]?.participationSeasons).toEqual(["2026"]);
  });

  it("counts a championship when the manager's roster won the title game", async () => {
    const tipId = "111";
    const tipRosters = normalizeRosters(
      [roster({ roster_id: 1, owner_id: "user-1", players: ["4046"] })],
      { leagueSeasonId: tipId, season: "2025" },
    );
    const client = createClient({
      getWinnersBracket: vi
        .fn()
        .mockResolvedValue([{ r: 1, m: 1, t1: 1, t2: 2, w: 1, l: 2, p: 1 }]),
    });
    const leagues = await enrichLeaguesWithParticipation(
      client,
      "user-1",
      [card({ leagueSeasonId: tipId, season: "2025" })],
      new Map([[tipId, tipRosters]]),
    );
    expect(leagues[0]?.championships).toBe(1);
    expect(leagues[0]?.runnerUpFinishes).toBe(0);
    expect(leagues[0]?.participationSeasons).toEqual(["2025"]);
  });

  it("counts a runner-up when the manager's roster lost the title game", async () => {
    const tipId = "222";
    const tipRosters = normalizeRosters(
      [roster({ roster_id: 2, owner_id: "user-1", players: ["4046"] })],
      { leagueSeasonId: tipId, season: "2025" },
    );
    const client = createClient({
      getWinnersBracket: vi
        .fn()
        .mockResolvedValue([{ r: 1, m: 1, t1: 1, t2: 2, w: 1, l: 2, p: 1 }]),
    });
    const leagues = await enrichLeaguesWithParticipation(
      client,
      "user-1",
      [card({ leagueSeasonId: tipId, season: "2025" })],
      new Map([[tipId, tipRosters]]),
    );
    expect(leagues[0]?.championships).toBe(0);
    expect(leagues[0]?.runnerUpFinishes).toBe(1);
  });
});
