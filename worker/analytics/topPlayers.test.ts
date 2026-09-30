import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { Player } from "../../shared/domain/player";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize/matchup";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";
import { computeManagerTopPlayers } from "./topPlayers";

function dto(
  rosterId: number,
  matchupId: number,
  points: number,
  playersPoints: Record<string, number>,
): SleeperMatchup {
  return {
    roster_id: rosterId,
    matchup_id: matchupId,
    points,
    custom_points: null,
    starters: [],
    players: Object.keys(playersPoints),
    players_points: playersPoints,
  };
}

function week(
  weekNum: number,
  rows: SleeperMatchup[],
  leagueSeasonId = "lg-2025",
  season = "2025",
) {
  const entries = normalizeMatchupEntries(rows, {
    leagueSeasonId,
    season,
    week: weekNum,
    ownersByRoster: new Map([
      [1, "mike"],
      [2, "tony"],
    ]),
  });
  return pairNormalizedMatchups(entries, { settings: { playoff_week_start: 15 } });
}

function player(playerId: string, fullName: string, position: string): Player {
  return {
    playerId,
    firstName: fullName.split(" ")[0] ?? null,
    lastName: fullName.split(" ").slice(1).join(" ") || null,
    fullName,
    position,
    team: "MIN",
    status: "Active",
    injuryStatus: null,
    active: true,
    fantasyPositions: [position],
    availability: available(),
  };
}

const catalog = new Map<string, Player>([
  ["qb1", player("qb1", "Josh Allen", "QB")],
  ["rb1", player("rb1", "Saquon Barkley", "RB")],
  ["wr1", player("wr1", "Justin Jefferson", "WR")],
  ["te1", player("te1", "Travis Kelce", "TE")],
  ["qb2", player("qb2", "Backup QB", "QB")],
]);

describe("computeManagerTopPlayers", () => {
  it("picks the best QB, RB, and WR/TE on the current roster", () => {
    const matchups = week(1, [
      dto(1, 1, 30, { qb1: 20, rb1: 15, wr1: 12, qb2: 5 }),
      dto(2, 1, 25, { te1: 18 }),
    ]);

    const result = computeManagerTopPlayers({
      tipLeagueSeasonId: "lg-2025",
      seasons: [{ leagueSeasonId: "lg-2025", season: "2025" }],
      matchups,
      rosterPlayerIds: ["qb1", "qb2", "rb1", "wr1"],
      playersById: catalog,
    });

    expect(result?.basis).toBe("current_season");
    expect(result?.season).toBe("2025");
    expect(result?.players.map((row) => `${row.slot}:${row.playerId}`)).toEqual([
      "QB:qb1",
      "RB:rb1",
      "WR/TE:wr1",
    ]);
    expect(result?.players.find((row) => row.slot === "QB")?.points).toBe(20);
  });

  it("uses league-wide points so an offseason acquisition still ranks", () => {
    const matchups = week(1, [dto(1, 1, 20, { wr1: 8 }), dto(2, 1, 30, { te1: 22 })]);

    const result = computeManagerTopPlayers({
      tipLeagueSeasonId: "lg-2025",
      seasons: [{ leagueSeasonId: "lg-2025", season: "2025" }],
      matchups,
      rosterPlayerIds: ["wr1", "te1"],
      playersById: catalog,
    });

    expect(result?.players.find((row) => row.slot === "WR/TE")?.playerId).toBe("te1");
    expect(result?.players.find((row) => row.slot === "WR/TE")?.points).toBe(22);
  });

  it("falls back to the previous season when the tip has no player points", () => {
    const previous = week(
      1,
      [dto(1, 1, 20, { qb1: 25 }), dto(2, 1, 10, { rb1: 10 })],
      "lg-2024",
      "2024",
    );
    const tip = week(
      1,
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 0,
          custom_points: null,
          starters: [],
          players: [],
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 0,
          custom_points: null,
          starters: [],
          players: [],
        },
      ],
      "lg-2025",
      "2025",
    );

    const result = computeManagerTopPlayers({
      tipLeagueSeasonId: "lg-2025",
      seasons: [
        { leagueSeasonId: "lg-2024", season: "2024" },
        { leagueSeasonId: "lg-2025", season: "2025" },
      ],
      matchups: [...previous, ...tip],
      rosterPlayerIds: ["qb1", "rb1"],
      playersById: catalog,
    });

    expect(result?.basis).toBe("previous_season");
    expect(result?.season).toBe("2024");
    expect(result?.players.find((row) => row.slot === "QB")?.points).toBe(25);
  });

  it("returns null when the roster is empty or no player points exist", () => {
    expect(
      computeManagerTopPlayers({
        tipLeagueSeasonId: "lg-2025",
        seasons: [{ leagueSeasonId: "lg-2025", season: "2025" }],
        matchups: [],
        rosterPlayerIds: [],
        playersById: catalog,
      }),
    ).toBeNull();

    expect(
      computeManagerTopPlayers({
        tipLeagueSeasonId: "lg-2025",
        seasons: [{ leagueSeasonId: "lg-2025", season: "2025" }],
        matchups: week(1, [dto(1, 1, 10, {}), dto(2, 1, 8, {})]),
        rosterPlayerIds: ["qb1"],
        playersById: catalog,
      }),
    ).toBeNull();
  });
});
