import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { LeagueOverviewPage } from "./LeagueOverviewPage";
import { LeagueMembersPage } from "./LeagueMembersPage";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import { LeagueOverviewProvider } from "../../lib/league/LeagueOverviewProvider";
import { clearLeagueOverviewCache } from "../../lib/api/overview";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearLeagueOverviewCache();
});

const summary: LeagueSummaryResponse = {
  league: {
    leagueSeasonId: "100",
    name: "Test League",
    season: "2024",
    status: "complete",
    sport: "nfl",
    totalRosters: 2,
    avatar: null,
    avatarUrl: null,
    leagueType: "Dynasty",
    previousLeagueSeasonId: null,
    fromAdjacentSeason: false,
    seasonsParticipated: null,
    leagueAgeYears: null,
    receptionScoring: null,
    isSuperflex: null,
    isTePremium: null,
  },
  historyImport: {
    status: "assembled_on_request",
    message: "on demand",
  },
};

const overviewPayload = {
  league: summary.league,
  seasonsTracked: 1,
  currentSeasonStatus: "complete",
  membershipCounts: { current: 1, former: 1 },
  totalHistoricalMatchups: 4,
  playoffHistory: { seasonsWithPlayoffs: 1, totalPlayoffGames: 2 },
  latestChampion: {
    season: "2024",
    leagueSeasonId: "100",
    managerId: "mike",
    displayName: "Mike",
    username: "mike",
  },
  leaderboards: {
    championships: [
      { managerId: "mike", displayName: "Mike", username: "mike", value: 1 },
    ],
    careerWins: [
      { managerId: "mike", displayName: "Mike", username: "mike", value: 3 },
    ],
    playoffWins: [
      { managerId: "mike", displayName: "Mike", username: "mike", value: 2 },
    ],
  },
  topRivalries: [
    {
      managerAId: "mike",
      managerBId: "tony",
      displayNameA: "Mike",
      displayNameB: "Tony",
      games: 4,
      winsForA: 3,
      winsForB: 1,
      ties: 0,
    },
  ],
  seasonTimeline: [
    {
      leagueSeasonId: "100",
      season: "2024",
      name: "Test League",
      status: "complete",
      totalRosters: 2,
      previousLeagueSeasonId: null,
      role: "requested",
      isCurrentSeason: false,
      groupsLoaded: [],
      warnings: [],
      memberCount: 2,
      rosterCount: 2,
      matchupWeekCount: 1,
      winnersBracketGames: 1,
      losersBracketGames: 0,
      draftCount: null,
      transactionRoundCount: null,
    },
  ],
  managers: [
    {
      managerId: "mike",
      displayName: "Mike",
      username: "mike",
      avatarUrl: null,
      teamName: "Mike FC",
      membershipStatus: "current",
      seasons: ["2024"],
      careerRecord: { wins: 3, losses: 1, ties: 0 },
      playoffRecord: { wins: 2, losses: 0, ties: 0 },
      missedPlayoffs: 0,
      championships: 1,
      coOwnerSeasons: [],
    },
    {
      managerId: "tony",
      displayName: "Tony",
      username: "tony",
      avatarUrl: null,
      teamName: "Tony FC",
      membershipStatus: "former",
      seasons: ["2023"],
      careerRecord: { wins: 1, losses: 3, ties: 0 },
      playoffRecord: { wins: 0, losses: 1, ties: 0 },
      missedPlayoffs: 1,
      championships: 0,
      coOwnerSeasons: [],
    },
  ],
  franchises: [],
  vacantRosters: [],
  warnings: [],
  partialData: false,
  analyticsAvailable: true,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
  chainStoppedReason: null,
};

function renderWithSummary(ui: ReactNode, path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LeagueSummaryProvider value={summary}>
        <Routes>
          <Route
            path="/leagues/:leagueId"
            element={<LeagueOverviewProvider leagueId="100">{ui}</LeagueOverviewProvider>}
          />
          <Route
            path="/leagues/:leagueId/members"
            element={<LeagueOverviewProvider leagueId="100">{ui}</LeagueOverviewProvider>}
          />
        </Routes>
      </LeagueSummaryProvider>
    </MemoryRouter>,
  );
}

describe("league overview / members UI", () => {
  it("renders historical overview stats from live overview API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => overviewPayload,
      }),
    );

    renderWithSummary(<LeagueOverviewPage />, "/leagues/100");

    expect(await screen.findByText("Latest completed champion")).toBeInTheDocument();
    expect(screen.getByText(/Mike · 2024/)).toBeInTheDocument();
    expect(screen.getByText(/Mike vs Tony/)).toBeInTheDocument();
    expect(screen.queryByText(/Analytics still pending/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Seasons tracked")).not.toBeInTheDocument();
    expect(screen.queryByText("Playoff seasons")).not.toBeInTheDocument();
    expect(screen.queryByText(/unique requests/i)).not.toBeInTheDocument();
  });

  it("separates current leaguemates from alumni", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => overviewPayload,
      }),
    );

    renderWithSummary(<LeagueMembersPage />, "/leagues/100/members");

    expect(await screen.findByText(/Current leaguemates \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Former leaguemates \/ alumni \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Mike FC/)).toBeInTheDocument();
    expect(screen.getByText("3-1")).toBeInTheDocument();
  });
});
