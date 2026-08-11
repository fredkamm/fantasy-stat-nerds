import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { SeasonsHubPage } from "./SeasonsHubPage";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  },
  historyImport: {
    status: "assembled_on_request",
    message: "on demand",
  },
};

const hubPayload = {
  league: summary.league,
  seasons: [
    {
      season: "2024",
      leagueSeasonId: "100",
      name: "Test League",
      status: "complete",
      isCurrentSeason: false,
      leagueSize: 2,
      playoffSize: 2,
      champion: {
        managerId: "111111111",
        displayName: "Mike",
        username: "mike",
        rosterSlotId: 1,
        franchiseId: null,
        teamName: "Mike FC",
      },
      runnerUp: {
        managerId: "222222222",
        displayName: "Tony",
        username: "tony",
        rosterSlotId: 2,
        franchiseId: null,
        teamName: "Tony FC",
      },
      winnersBracketGames: 1,
      losersBracketGames: 0,
      matchupWeekCount: 2,
      bracketAvailable: true,
    },
  ],
  playoffLeaderboard: [
    {
      manager: {
        managerId: "111111111",
        displayName: "Mike",
        username: "mike",
        rosterSlotId: null,
        franchiseId: null,
        teamName: null,
      },
      playoffAppearances: 1,
      playoffGames: 1,
      playoffWins: 1,
      playoffLosses: 0,
      playoffTies: 0,
      playoffWinningPercentage: 1,
      championships: 1,
      runnerUpFinishes: 0,
      sampleMet: false,
    },
  ],
  playoffSampleMinimum: 3,
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <LeagueSummaryProvider value={summary}>
      <MemoryRouter initialEntries={["/leagues/100/seasons"]}>
        <Routes>
          <Route path="/leagues/:leagueId/seasons" element={children} />
        </Routes>
      </MemoryRouter>
    </LeagueSummaryProvider>
  );
}

describe("SeasonsHubPage", () => {
  it("renders season list and playoff history", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => hubPayload,
      }),
    );

    render(
      <Wrapper>
        <SeasonsHubPage />
      </Wrapper>,
    );

    expect(await screen.findByText("Seasons / Playoffs")).toBeTruthy();
    expect(screen.getByText(/Champ Mike/)).toBeTruthy();
    expect(screen.getByText("Playoff history")).toBeTruthy();
    expect(screen.getByText("Mike")).toBeTruthy();
  });
});
