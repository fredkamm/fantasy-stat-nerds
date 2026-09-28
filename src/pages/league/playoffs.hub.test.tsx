import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { PlayoffsPage } from "./PlayoffsPage";
import { LeagueOverviewContext } from "../../lib/league/leagueOverviewContextObject";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";
import type {
  DirectoryManagerCard,
  LeagueOverviewResponse,
} from "../../../shared/api/overview";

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
  historyImport: {
    status: "assembled_on_request",
    message: "on demand",
  },
};

const hubPayload = {
  league: summary.league,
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
      playoffAppearancePercentage: 1,
      playoffGames: 1,
      playoffWins: 1,
      playoffLosses: 0,
      playoffTies: 0,
      playoffWinningPercentage: 1,
      championships: 1,
      runnerUpFinishes: 0,
      sampleMet: false,
    },
    {
      manager: {
        managerId: "333333333",
        displayName: "Pat",
        username: "pat",
        rosterSlotId: null,
        franchiseId: null,
        teamName: null,
      },
      playoffAppearances: 0,
      playoffAppearancePercentage: 0,
      playoffGames: 0,
      playoffWins: 0,
      playoffLosses: 0,
      playoffTies: 0,
      playoffWinningPercentage: null,
      championships: 0,
      runnerUpFinishes: 0,
      sampleMet: false,
    },
  ],
  playoffSampleMinimum: 3,
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function Wrapper({
  children,
  overview = null,
}: {
  children: ReactNode;
  overview?: LeagueOverviewResponse | null;
}) {
  return (
    <LeagueOverviewContext.Provider
      value={{ overview, error: null, loading: false, reload: () => {} }}
    >
      <LeagueSummaryProvider value={summary}>
        <MemoryRouter initialEntries={["/leagues/100/playoffs"]}>
          <Routes>
            <Route path="/leagues/:leagueId/playoffs" element={children} />
          </Routes>
        </MemoryRouter>
      </LeagueSummaryProvider>
    </LeagueOverviewContext.Provider>
  );
}

describe("PlayoffsPage", () => {
  it("renders playoff history leaderboard", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => hubPayload,
      }),
    );

    render(
      <Wrapper>
        <PlayoffsPage />
      </Wrapper>,
    );

    expect(await screen.findByRole("link", { name: "Open Mike profile" })).toBeTruthy();
    expect(screen.getByLabelText("Champion")).toBeInTheDocument();
    expect(screen.getByText("Champion")).toBeInTheDocument();
    expect(screen.queryByText("1 title")).not.toBeInTheDocument();
    expect(screen.getAllByText("App%").length).toBe(2);
    expect(screen.getByText("100% · 1")).toBeTruthy();
    expect(screen.getByText("1-0")).toBeTruthy();
    expect(screen.getByText("Small sample")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Pat profile" })).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("ranks current managers 1–N and leaves alumni unranked", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...hubPayload,
          playoffLeaderboard: [
            hubPayload.playoffLeaderboard[1],
            hubPayload.playoffLeaderboard[0],
          ],
        }),
      }),
    );

    const directory = (
      overrides: Partial<DirectoryManagerCard> &
        Pick<
          DirectoryManagerCard,
          "managerId" | "displayName" | "username" | "membershipStatus"
        >,
    ): DirectoryManagerCard => ({
      avatarUrl: null,
      teamName: null,
      seasons: ["2024"],
      careerRecord: { wins: 0, losses: 0, ties: 0 },
      medianRecord: null,
      playoffRecord: { wins: 0, losses: 0, ties: 0 },
      missedPlayoffs: 0,
      championships: 0,
      awards: [],
      coOwnerSeasons: [],
      ...overrides,
    });

    const overview: LeagueOverviewResponse = {
      league: summary.league,
      seasonsTracked: 1,
      currentSeasonStatus: "complete",
      membershipCounts: { current: 1, former: 1 },
      playoffHistory: { seasonsWithPlayoffs: 1, totalPlayoffGames: 1 },
      latestChampion: null,
      latestRunnerUp: null,
      leaderboards: {
        championships: [],
        runnerUps: [],
        careerWins: [],
        medianWins: [],
        playoffWins: [],
        playoffLosses: [],
        highestScores: [],
        seasonScoring: [],
      },
      leagueMedianEnabled: false,
      seasonTimeline: [],
      managers: [
        directory({
          managerId: "111111111",
          displayName: "Mike",
          username: "mike",
          membershipStatus: "current",
          championships: 1,
          awards: [
            { kind: "champion", count: 1, seasons: ["2024"] },
            { kind: "scoringTitle", count: 1, seasons: ["2024"] },
          ],
        }),
        directory({
          managerId: "333333333",
          displayName: "Pat",
          username: "pat",
          membershipStatus: "former",
        }),
      ],
      franchises: [],
      vacantRosters: [],
      warnings: [],
      partialData: false,
      analyticsAvailable: true,
      requestSummary: hubPayload.requestSummary,
      chainStoppedReason: null,
    };

    render(
      <Wrapper overview={overview}>
        <PlayoffsPage />
      </Wrapper>,
    );

    expect(await screen.findByText("Current (1)")).toBeTruthy();
    const current = screen.getByText("Current (1)").closest("section");
    const alumniToggle = screen.getByRole("button", { name: "Alumni (1)" });
    expect(current).toBeTruthy();
    expect(alumniToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Pat")).toBeNull();
    expect(within(current!).getByLabelText("Rank 1")).toBeTruthy();
    expect(within(current!).getByText("Mike")).toBeTruthy();
    expect(within(current!).getByLabelText("Current")).toBeTruthy();
    expect(within(current!).getByText("1 season · 2024")).toBeTruthy();
    expect(within(current!).getByLabelText("Champion · 2024")).toBeTruthy();
    expect(within(current!).queryByText("Top scorer")).toBeNull();

    await user.click(alumniToggle);
    expect(alumniToggle).toHaveAttribute("aria-expanded", "true");
    const alumni = alumniToggle.closest("section");
    expect(within(alumni!).getByText("Pat")).toBeTruthy();
    expect(within(alumni!).getByLabelText("Alumni")).toBeTruthy();
    expect(within(alumni!).queryByLabelText(/Rank /)).toBeNull();
  });
});
