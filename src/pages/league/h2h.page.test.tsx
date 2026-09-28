import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useSearchParams } from "react-router";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import { HeadToHeadPage } from "./HeadToHeadPage";
import { LeagueOverviewContext } from "../../lib/league/leagueOverviewContextObject";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const overview: LeagueOverviewResponse = {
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
  seasonsTracked: 1,
  currentSeasonStatus: "complete",
  membershipCounts: { current: 2, former: 0 },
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
    {
      managerId: "111111111",
      displayName: "Mike",
      username: "mike",
      avatarUrl: null,
      teamName: "Mike FC",
      membershipStatus: "current",
      seasons: ["2024"],
      careerRecord: { wins: 1, losses: 0, ties: 0 },
      medianRecord: null,
      playoffRecord: { wins: 0, losses: 0, ties: 0 },
      missedPlayoffs: 0,
      championships: 0,
      awards: [],
      coOwnerSeasons: [],
    },
    {
      managerId: "222222222",
      displayName: "Tony",
      username: "tony",
      avatarUrl: null,
      teamName: "Tony FC",
      membershipStatus: "current",
      seasons: ["2024"],
      careerRecord: { wins: 0, losses: 1, ties: 0 },
      medianRecord: null,
      playoffRecord: { wins: 0, losses: 0, ties: 0 },
      missedPlayoffs: 0,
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

const seriesPayload = {
  league: overview.league,
  managerA: {
    managerId: "111111111",
    displayName: "Mike",
    username: "mike",
    membershipStatus: "current",
  },
  managerB: {
    managerId: "222222222",
    displayName: "Tony",
    username: "tony",
    membershipStatus: "current",
  },
  overall: {
    meetings: 1,
    winsForA: 1,
    winsForB: 0,
    ties: 0,
    winPercentageForA: 1,
    pointsForA: 120,
    pointsForB: 100,
    pointDifferentialForA: 20,
  },
  regularSeason: { record: { wins: 1, losses: 0, ties: 0 }, meetings: 1 },
  playoffs: {
    record: { wins: 0, losses: 0, ties: 0 },
    meetings: 0,
  },
  series: {
    currentStreakForA: "W1",
    mostRecent: {
      season: "2024",
      week: 3,
      leagueSeasonId: "100",
      matchupPairId: 1,
      stage: "regular",
      managerAScore: 120,
      managerBScore: 100,
      outcomeForA: "win",
      margin: 20,
      combined: 220,
      isChampionshipMeeting: false,
      isEliminationMeeting: false,
    },
    closestGame: null,
    biggestWinForA: null,
    biggestWinForB: null,
    highestCombined: null,
  },
  rivalry: {
    competitiveness: 1,
    volume: 1,
    playoffPresence: 0,
    playoffCompetitiveness: 0,
    stakes: 0,
    scoreCompetitiveness: 1,
    weightedScore: 2.35,
    qualifies: true,
    label: "Strong Rivalry",
    reasons: ["Enough regular-season meetings to classify."],
    minMeetings: 4,
  },
  meetings: [
    {
      season: "2024",
      week: 3,
      leagueSeasonId: "100",
      matchupPairId: 1,
      stage: "regular",
      managerAScore: 120,
      managerBScore: 100,
      outcomeForA: "win",
      margin: 20,
      combined: 220,
      isChampionshipMeeting: false,
      isEliminationMeeting: false,
    },
  ],
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

const boardPayload = {
  league: overview.league,
  focus: seriesPayload.managerA,
  sort: "strongest_rivalry",
  rows: [
    {
      opponent: seriesPayload.managerB,
      meetings: 1,
      wins: 1,
      losses: 0,
      ties: 0,
      playoffMeetings: 0,
      playoffRecord: { wins: 0, losses: 0, ties: 0 },
      currentStreak: "W1",
      rivalry: seriesPayload.rivalry,
    },
  ],
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function QueryProbe() {
  const [params] = useSearchParams();
  return <div data-testid="query">{params.toString()}</div>;
}

function renderPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LeagueOverviewContext.Provider
        value={{ overview, error: null, loading: false, reload: () => {} }}
      >
        <Routes>
          <Route
            path="/leagues/:leagueId/h2h"
            element={
              <>
                <HeadToHeadPage />
                <QueryProbe />
              </>
            }
          />
        </Routes>
      </LeagueOverviewContext.Provider>
    </MemoryRouter>,
  );
}

function stubFetch() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/h2h/board")) {
      return { ok: true, json: async () => boardPayload };
    }
    if (url.includes("/h2h?")) {
      return { ok: true, json: async () => seriesPayload };
    }
    return { ok: false, json: async () => ({ error: "not_found", message: url }) };
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("H2H page", () => {
  it("seeds Manager A as the searched user on first load", async () => {
    stubFetch();
    rememberFocusUserId("222222222");
    renderPage("/leagues/100/h2h");

    expect(await screen.findByTestId("query")).toHaveTextContent("managerA=222222222");
    expect(screen.getByTestId("query")).toHaveTextContent("managerB=111111111");
    expect(screen.getByTestId("query")).toHaveTextContent("board=222222222");
    expect(screen.getByRole("button", { name: "Manager A" })).toHaveTextContent("Tony");
  });

  it("swaps both sides from the vs control", async () => {
    const user = userEvent.setup();
    stubFetch();
    renderPage("/leagues/100/h2h?managerA=111111111&managerB=222222222");
    await screen.findAllByText("Strong Rivalry");

    await user.click(screen.getByRole("button", { name: "Swap managers" }));

    expect(screen.getByTestId("query").textContent).toContain("managerA=222222222");
    expect(screen.getByTestId("query").textContent).toContain("managerB=111111111");
  });

  it("lands a managerA/managerB deep link on the matchup tab", async () => {
    stubFetch();
    renderPage("/leagues/100/h2h?managerA=111111111&managerB=222222222");

    expect(screen.getByRole("tab", { name: "Matchup" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect((await screen.findAllByText("Strong Rivalry")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("1-0").length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "Series" })).toBeInTheDocument();
    expect(screen.getByText("Margin")).toBeInTheDocument();
    expect(screen.getAllByText("+20.0").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Regular").length).toBeGreaterThan(0);
    expect(screen.queryByText("playoffs")).not.toBeInTheDocument();
  });

  it("writes view=board when switching tabs", async () => {
    const user = userEvent.setup();
    stubFetch();
    renderPage("/leagues/100/h2h?managerA=111111111&managerB=222222222");
    await screen.findAllByText("Strong Rivalry");

    await user.click(screen.getByRole("tab", { name: "Rivalry board" }));

    expect(screen.getByRole("tab", { name: "Rivalry board" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("query").textContent).toContain("view=board");
    expect(screen.getByRole("button", { name: "Focus manager" })).toHaveTextContent(
      "Mike",
    );
    expect(screen.getByRole("button", { name: "Sort" })).toHaveTextContent(
      "Strongest rivalry",
    );
    expect(await screen.findByText(/1 opponent/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Tony/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Focus manager" }));
    await user.click(screen.getByRole("option", { name: "Tony" }));
    expect(screen.getByTestId("query").textContent).toContain("board=222222222");
  });

  it("opens the matchup tab from a rivalry board row", async () => {
    const user = userEvent.setup();
    stubFetch();
    renderPage(
      "/leagues/100/h2h?managerA=111111111&managerB=222222222&view=board&board=111111111",
    );

    await user.click(await screen.findByRole("button", { name: /Tony/ }));

    expect(screen.getByRole("tab", { name: "Matchup" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("query").textContent).toContain("view=matchup");
    expect(screen.getByTestId("query").textContent).toContain("managerB=222222222");
    expect(await screen.findAllByText("Strong Rivalry")).not.toHaveLength(0);
  });

  it("hides the weighted score until the rivalry disclosure opens", async () => {
    const user = userEvent.setup();
    stubFetch();
    renderPage("/leagues/100/h2h?managerA=111111111&managerB=222222222");
    await screen.findAllByText("Strong Rivalry");

    expect(screen.queryByText("2.35")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Rivalry score/ }));

    expect(screen.getByText("2.35")).toBeInTheDocument();
    expect(
      screen.getByText("Enough regular-season meetings to classify."),
    ).toBeInTheDocument();
  });
});
