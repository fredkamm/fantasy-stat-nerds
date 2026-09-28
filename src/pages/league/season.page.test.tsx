import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { SeasonPage } from "./SeasonPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const detailPayload = {
  league: {
    leagueSeasonId: "100",
    name: "Test League",
    season: "2024",
    status: "complete",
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
  },
  season: {
    season: "2024",
    leagueSeasonId: "100",
    name: "Test League",
    status: "complete",
    isCurrentSeason: false,
    leagueSize: 12,
    playoffSize: 6,
  },
  summary: { regularSeasonGames: 14, playoffGames: 5 },
  standings: [
    {
      manager: {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        rosterSlotId: 1,
        franchiseId: null,
        teamName: "Mike FC",
      },
      regularSeason: { wins: 10, losses: 3, ties: 0 },
      medianRecord: null,
      overallRecord: { wins: 10, losses: 3, ties: 0 },
      pointsFor: 1400,
      pointsAgainst: 1200,
      playoffAppearance: true,
      finish: 1,
      championship: true,
      runnerUp: false,
    },
  ],
  champion: {
    managerId: "mike",
    displayName: "Mike",
    username: "mike",
    rosterSlotId: 1,
    franchiseId: null,
    teamName: "Mike FC",
  },
  runnerUp: {
    managerId: "tony",
    displayName: "Tony",
    username: "tony",
    rosterSlotId: 2,
    franchiseId: null,
    teamName: "Tony FC",
  },
  bracket: {
    available: true,
    winnersRounds: [
      {
        round: 3,
        label: "Championship",
        games: [
          {
            round: 3,
            match: 1,
            placement: null,
            bracket: "winners",
            team1: {
              managerId: "mike",
              displayName: "Mike",
              username: "mike",
              rosterSlotId: 1,
              franchiseId: null,
              teamName: null,
            },
            team2: {
              managerId: "tony",
              displayName: "Tony",
              username: "tony",
              rosterSlotId: 2,
              franchiseId: null,
              teamName: null,
            },
            winner: {
              managerId: "mike",
              displayName: "Mike",
              username: "mike",
              rosterSlotId: 1,
              franchiseId: null,
              teamName: null,
            },
            loser: {
              managerId: "tony",
              displayName: "Tony",
              username: "tony",
              rosterSlotId: 2,
              franchiseId: null,
              teamName: null,
            },
            team1Score: 130,
            team2Score: 110,
            isChampionship: true,
          },
        ],
      },
    ],
  },
  notables: [
    {
      id: "highest-scorer",
      label: "Highest scorer",
      highlight: 1400,
      managerLabel: "Mike",
      managerId: "mike",
      detail: "Season points for",
      detailPath: "/leagues/100/managers/mike",
    },
    {
      id: "top-first-half-scorer",
      label: "Highest 1st half scorer",
      highlight: 720,
      managerLabel: "Mike",
      managerId: "mike",
      detail: "Weeks 1-7 points for",
      detailPath: "/leagues/100/managers/mike",
    },
    {
      id: "top-second-half-scorer",
      label: "Highest 2nd half scorer",
      highlight: 680,
      managerLabel: "Tony",
      managerId: "tony",
      detail: "Weeks 8-14 points for",
      detailPath: "/leagues/100/managers/tony",
    },
  ],
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

describe("season page UI", () => {
  function renderSeason() {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => detailPayload,
      }),
    );

    render(
      <MemoryRouter initialEntries={["/leagues/100/seasons/2024"]}>
        <Routes>
          <Route path="/leagues/:leagueId/seasons/:season" element={<SeasonPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("leads with the year and drops duplicate season chrome", async () => {
    renderSeason();

    expect(await screen.findByRole("heading", { name: "2024" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All seasons/ })).toHaveAttribute(
      "href",
      "/leagues/100/seasons",
    );
    expect(screen.getByText("12 teams")).toBeInTheDocument();
    expect(screen.getByText("6 playoff teams")).toBeInTheDocument();
    expect(screen.getAllByText("Champion").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Standings/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Playoff bracket/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Season highlights/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Playoff bracket/ }));
    expect(screen.getByText("130.0")).toBeInTheDocument();
    expect(screen.getByText("110.0")).toBeInTheDocument();
  });

  it("lists 1st and 2nd half scorers under season highlights", async () => {
    renderSeason();

    await userEvent.click(
      await screen.findByRole("button", { name: /Season highlights/ }),
    );
    expect(screen.getAllByText("Highest 1st half scorer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Highest 2nd half scorer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Weeks 1-7 points for").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Weeks 8-14 points for").length).toBeGreaterThan(0);
  });
});
