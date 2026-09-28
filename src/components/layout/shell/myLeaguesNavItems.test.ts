import { describe, expect, it } from "vitest";
import type { DiscoveryLeagueCard } from "../../../../shared/api/discovery";
import { pickSidebarLeagues } from "./myLeaguesNavItems";

function league(id: string): DiscoveryLeagueCard {
  return {
    leagueSeasonId: id,
    name: id,
    season: "2025",
    status: null,
    sport: "nfl",
    totalRosters: 12,
    avatar: null,
    avatarUrl: null,
    leagueType: null,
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
  };
}

describe("pickSidebarLeagues", () => {
  const leagues = ["a", "b", "c", "d", "e", "f", "g"].map(league);

  it("returns every league when there are three or fewer", () => {
    expect(pickSidebarLeagues(leagues.slice(0, 2), null)).toEqual({
      shown: leagues.slice(0, 2),
      moreCount: 0,
    });
  });

  it("keeps the first three and counts the rest", () => {
    const picked = pickSidebarLeagues(leagues, null);
    expect(picked.shown.map((item) => item.leagueSeasonId)).toEqual(["a", "b", "c"]);
    expect(picked.moreCount).toBe(4);
  });

  it("swaps the current league into the last row when it is past the cap", () => {
    const picked = pickSidebarLeagues(leagues, "g");
    expect(picked.shown.map((item) => item.leagueSeasonId)).toEqual(["a", "b", "g"]);
    expect(picked.moreCount).toBe(4);
  });
});
