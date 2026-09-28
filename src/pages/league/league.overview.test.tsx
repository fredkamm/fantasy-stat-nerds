import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import userEvent from "@testing-library/user-event";
import { LeagueOverviewPage } from "./LeagueOverviewPage";
import { LeagueMembersPage } from "./LeagueMembersPage";
import { LeagueSeasonsPage } from "./LeagueSeasonsPage";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import { LeagueOverviewProvider } from "../../lib/league/LeagueOverviewProvider";
import { clearLeagueOverviewCache } from "../../lib/api/overview";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearLeagueOverviewCache();
  sessionStorage.clear();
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

const overviewPayload = {
  league: summary.league,
  seasonsTracked: 1,
  currentSeasonStatus: "complete",
  membershipCounts: { current: 1, former: 1 },
  playoffHistory: { seasonsWithPlayoffs: 1, totalPlayoffGames: 2 },
  latestChampion: {
    season: "2024",
    leagueSeasonId: "100",
    managerId: "mike",
    displayName: "Mike",
    username: "mike",
  },
  latestRunnerUp: {
    season: "2024",
    leagueSeasonId: "100",
    managerId: "tony",
    displayName: "Tony",
    username: "tony",
  },
  leaderboards: {
    championships: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 1,
        championships: 1,
        runnerUpFinishes: 0,
        seasons: ["2024"],
      },
    ],
    runnerUps: [
      {
        managerId: "tony",
        displayName: "Tony",
        username: "tony",
        value: 1,
        championships: 0,
        runnerUpFinishes: 1,
        seasons: ["2024"],
      },
    ],
    careerWins: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 3,
        seasons: 1,
        playoffAppearances: 1,
        record: { wins: 3, losses: 0, ties: 0 },
      },
    ],
    playoffWins: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 2,
        seasons: 1,
        playoffAppearances: 1,
        record: { wins: 2, losses: 0, ties: 0 },
      },
    ],
    medianWins: [],
    playoffLosses: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 0,
        seasons: 1,
        playoffAppearances: 1,
        record: { wins: 2, losses: 0, ties: 0 },
      },
    ],
    highestScores: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 168.4,
        week: 7,
        season: "2024",
      },
    ],
    seasonScoring: [
      {
        managerId: "mike",
        displayName: "Mike",
        username: "mike",
        value: 1400.2,
        seasons: 1,
      },
    ],
  },
  leagueMedianEnabled: false,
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
      playoffTeams: 6,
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
      medianRecord: null,
      playoffRecord: { wins: 2, losses: 0, ties: 0 },
      missedPlayoffs: 0,
      championships: 1,
      awards: [{ kind: "champion", count: 1, seasons: ["2024"] }],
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
      medianRecord: null,
      playoffRecord: { wins: 0, losses: 1, ties: 0 },
      missedPlayoffs: 1,
      championships: 0,
      awards: [],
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
          <Route
            path="/leagues/:leagueId/seasons"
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

    expect(
      await screen.findByRole("heading", { name: "2024 championship" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Champion")).toBeInTheDocument();
    expect(screen.getAllByText("Second place").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Mike").length).toBeGreaterThan(0);
    expect(screen.getByText("1 title")).toBeInTheDocument();
    expect(screen.getByText("1 second")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Leaderboards" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Titles" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Championships/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: /Second place/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: "Wins" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scoring" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Playoffs" })).toBeInTheDocument();
  });

  it("opens one leaderboard dropdown at a time within a category", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => overviewPayload,
      }),
    );

    renderWithSummary(<LeagueOverviewPage />, "/leagues/100");

    expect(await screen.findByRole("button", { name: /Championships/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Wins" }));
    expect(screen.getByRole("button", { name: "Wins" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /H2H wins/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Titles" }));
    const championships = screen.getByRole("button", { name: /Championships/ });
    const secondPlace = screen.getByRole("button", { name: /Second place/ });
    expect(championships).toHaveAttribute("aria-expanded", "true");
    expect(secondPlace).toHaveAttribute("aria-expanded", "false");

    await user.click(secondPlace);
    expect(championships).toHaveAttribute("aria-expanded", "false");
    expect(secondPlace).toHaveAttribute("aria-expanded", "true");
  });

  it("shows median wins only when the league has used a median", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...overviewPayload,
          leagueMedianEnabled: true,
          leaderboards: {
            ...overviewPayload.leaderboards,
            medianWins: [
              {
                managerId: "mike",
                displayName: "Mike",
                username: "mike",
                value: 4,
                seasons: 1,
                playoffAppearances: 1,
                record: { wins: 4, losses: 2, ties: 0 },
              },
            ],
          },
        }),
      }),
    );

    renderWithSummary(<LeagueOverviewPage />, "/leagues/100");

    await user.click(await screen.findByRole("button", { name: "Wins" }));
    expect(screen.getByRole("button", { name: /Median wins/ })).toBeInTheDocument();
    expect(screen.getByText(/Mike · 4-2/)).toBeInTheDocument();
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

    expect(await screen.findByText(/Current \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Alumni \(1\)/)).toBeInTheDocument();
    expect(screen.getByText("Mike FC")).toBeInTheDocument();
    expect(screen.getByText("1 season · 2024")).toBeInTheDocument();
    expect(screen.getAllByText("H2H")).toHaveLength(2);
    expect(screen.getByText("3-1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Mike profile" })).toBeInTheDocument();
    expect(screen.getByLabelText("Champion · 2024")).toBeInTheDocument();
    expect(screen.getByText("Champion")).toBeInTheDocument();
    expect(screen.queryByText("Titles")).not.toBeInTheDocument();
    expect(screen.queryByText("Median")).not.toBeInTheDocument();
  });

  it("hides alumni who were only co-owners", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...overviewPayload,
          managers: [
            ...overviewPayload.managers,
            {
              managerId: "pat",
              displayName: "Pat",
              username: "pat",
              avatarUrl: null,
              teamName: null,
              membershipStatus: "former",
              seasons: [],
              careerRecord: { wins: 0, losses: 0, ties: 0 },
              medianRecord: null,
              playoffRecord: { wins: 0, losses: 0, ties: 0 },
              missedPlayoffs: 0,
              championships: 0,
              awards: [],
              coOwnerSeasons: ["2023"],
            },
          ],
        }),
      }),
    );

    renderWithSummary(<LeagueMembersPage />, "/leagues/100/members");

    expect(await screen.findByText(/Alumni \(1\)/)).toBeInTheDocument();
    expect(screen.queryByText("Pat")).not.toBeInTheDocument();
    expect(screen.getByText("Tony")).toBeInTheDocument();
  });

  it("lists the searched user first among current leaguemates", async () => {
    rememberFocusUserId("sam");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...overviewPayload,
          managers: [
            overviewPayload.managers[0],
            {
              ...overviewPayload.managers[0],
              managerId: "sam",
              displayName: "Sam",
              username: "sam",
              teamName: "Sam FC",
            },
            overviewPayload.managers[1],
          ],
        }),
      }),
    );

    renderWithSummary(<LeagueMembersPage />, "/leagues/100/members");

    expect(await screen.findByText(/Current \(2\)/)).toBeInTheDocument();
    const profiles = screen.getAllByRole("link", { name: /Open .+ profile/ });
    expect(profiles[0]).toHaveAttribute("aria-label", "Open Sam profile");
    expect(profiles[1]).toHaveAttribute("aria-label", "Open Mike profile");
  });

  it("shows median record on member cards only when the league used median", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...overviewPayload,
          leagueMedianEnabled: true,
          managers: overviewPayload.managers.map((manager) =>
            manager.managerId === "mike"
              ? { ...manager, medianRecord: { wins: 4, losses: 2, ties: 0 } }
              : { ...manager, medianRecord: { wins: 0, losses: 1, ties: 0 } },
          ),
        }),
      }),
    );

    renderWithSummary(<LeagueMembersPage />, "/leagues/100/members");

    expect(await screen.findByText(/Current \(1\)/)).toBeInTheDocument();
    expect(screen.getAllByText("H2H")).toHaveLength(2);
    expect(screen.getAllByText("Median")).toHaveLength(2);
    expect(screen.getByText("4-2")).toBeInTheDocument();
  });

  it("renders the season timeline on the seasons page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => overviewPayload,
      }),
    );

    renderWithSummary(<LeagueSeasonsPage />, "/leagues/100/seasons");

    expect(await screen.findByRole("heading", { name: "2024" })).toBeInTheDocument();
    expect(screen.queryByText("Test League")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open 2024 season/ })).toHaveAttribute(
      "href",
      "/leagues/100/seasons/2024",
    );
    expect(screen.getByText("2 teams · 6 playoff teams")).toBeInTheDocument();
  });
});
