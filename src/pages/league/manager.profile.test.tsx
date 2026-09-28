import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { ManagerProfilePage } from "./ManagerProfilePage";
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

const profilePayload = {
  league: summary.league,
  managerId: "111111111",
  displayName: "Mike",
  username: "mike",
  avatarUrl: null,
  membershipStatus: "current",
  teamName: "Mike FC",
  seasonsParticipated: ["2024"],
  championships: 1,
  awards: [{ kind: "champion", count: 1, seasons: ["2024"] }],
  career: {
    seasons: 1,
    games: 1,
    wins: 1,
    losses: 0,
    ties: 0,
    winningPercentage: 1,
    regularSeason: { wins: 1, losses: 0, ties: 0 },
    playoff: { wins: 0, losses: 0, ties: 0 },
    playoffWinningPercentage: null,
    playoffAppearances: 1,
    missedPlayoffs: 0,
    medianRecord: null,
    championships: 1,
    runnerUpFinishes: 0,
    pointsFor: 120,
    pointsPerGame: 120,
  },
  seasonHistory: [
    {
      season: "2024",
      leagueSeasonId: "100",
      record: { wins: 1, losses: 0, ties: 0 },
      playoffRecord: { wins: 0, losses: 0, ties: 0 },
      medianRecord: null,
      overallRecord: { wins: 1, losses: 0, ties: 0 },
      finish: 1,
      playoffAppearance: true,
      championship: true,
      runnerUp: false,
      playoffField: true,
      status: "complete",
      isCurrentSeason: false,
      teamName: "Mike FC",
      displayName: "Mike",
      username: "mike",
      pointsFor: 120,
    },
  ],
  currentRoster: {
    leagueSeasonId: "100",
    season: "2024",
    positions: ["QB", "RB", "WR", "TE"],
    players: [
      {
        playerId: "lance",
        fullName: "Trey Lance",
        position: "WR",
        fantasyPositions: ["WR"],
        team: "NO",
        slot: "starter",
        points: 12,
        metadataMissing: false,
      },
      {
        playerId: "4046",
        fullName: "Justin Jefferson",
        position: "WR",
        fantasyPositions: ["WR"],
        team: "MIN",
        slot: "starter",
        points: 180,
        metadataMissing: false,
      },
    ],
  },
  h2hPreview: {
    series: [
      {
        managerAId: "111111111",
        managerBId: "222222222",
        displayNameB: "Tony",
        usernameB: "tony",
        membershipStatus: "current",
        games: 10,
        winsForA: 8,
        winsForB: 2,
        ties: 0,
        winPercentageForA: 0.8,
        currentStreak: "W3",
        playoffMeetings: 2,
        playoffRecord: { wins: 2, losses: 0, ties: 0 },
        rivalryLabel: "Rivalry",
      },
      {
        managerAId: "111111111",
        managerBId: "333333333",
        displayNameB: "Dana",
        usernameB: "danashdale",
        membershipStatus: "former",
        games: 6,
        winsForA: 1,
        winsForB: 5,
        ties: 0,
        winPercentageForA: 1 / 6,
        currentStreak: "L2",
        playoffMeetings: 1,
        playoffRecord: { wins: 0, losses: 1, ties: 0 },
        rivalryLabel: "One-Sided Series",
      },
    ],
    softSpot: {
      managerAId: "111111111",
      managerBId: "222222222",
      displayNameB: "Tony",
      usernameB: "tony",
      membershipStatus: "current",
      games: 10,
      winsForA: 8,
      winsForB: 2,
      ties: 0,
      winPercentageForA: 0.8,
      currentStreak: "W3",
      playoffMeetings: 2,
      playoffRecord: { wins: 2, losses: 0, ties: 0 },
      rivalryLabel: "Rivalry",
    },
    nemesis: {
      managerAId: "111111111",
      managerBId: "333333333",
      displayNameB: "Dana",
      usernameB: "danashdale",
      membershipStatus: "former",
      games: 6,
      winsForA: 1,
      winsForB: 5,
      ties: 0,
      winPercentageForA: 1 / 6,
      currentStreak: "L2",
      playoffMeetings: 1,
      playoffRecord: { wins: 0, losses: 1, ties: 0 },
      rivalryLabel: "One-Sided Series",
    },
  },
  mostRosteredPlayers: [
    {
      playerId: "4046",
      fullName: "Tom Brady",
      position: "QB",
      team: "NE",
      seasonCount: 5,
    },
    {
      playerId: "6794",
      fullName: "Ja'Marr Chase",
      position: "WR",
      team: "CIN",
      seasonCount: 4,
    },
    {
      playerId: "p3",
      fullName: "Justin Jefferson",
      position: "WR",
      team: "MIN",
      seasonCount: 3,
    },
    {
      playerId: "p4",
      fullName: "Saquon Barkley",
      position: "RB",
      team: "PHI",
      seasonCount: 3,
    },
    {
      playerId: "p5",
      fullName: "Travis Kelce",
      position: "TE",
      team: "KC",
      seasonCount: 2,
    },
  ],
  firstRoundDrafts: [
    {
      draftId: "d-2024",
      season: "2024",
      leagueSeasonId: "100",
      draftType: "linear",
      picks: [
        {
          pickNo: 3,
          draftSlot: 3,
          playerId: "nabers",
          fullName: "Malik Nabers",
          position: "WR",
          team: "NYG",
        },
      ],
    },
    {
      draftId: "d-2023",
      season: "2023",
      leagueSeasonId: "99",
      draftType: "linear",
      picks: [],
    },
  ],
  topPlayers: {
    season: "2024",
    basis: "current_season",
    players: [
      {
        slot: "WR/TE",
        playerId: "4046",
        fullName: "Justin Jefferson",
        position: "WR",
        team: "MIN",
        points: 22.4,
        weeks: 1,
      },
    ],
  },
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function renderProfile(
  ui: ReactNode,
  path = "/leagues/100/managers/111111111",
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LeagueSummaryProvider value={summary}>
        <Routes>
          <Route path="/leagues/:leagueId/managers/:managerId" element={ui} />
        </Routes>
      </LeagueSummaryProvider>
    </MemoryRouter>,
  );
}

describe("manager profile UI", () => {
  it("renders league-scoped career, roster, and season history", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    renderProfile(<ManagerProfilePage />);

    expect(await screen.findByRole("heading", { name: "Mike" })).toBeInTheDocument();
    expect(screen.getByLabelText("Champion · 2024")).toBeInTheDocument();
    expect(screen.getByText(/Mike FC · 1 season · 2024/)).toBeInTheDocument();
    expect(screen.queryByText("Titles")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Current")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Career" })).toBeInTheDocument();
    expect(screen.getAllByText("H2H").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1-0").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Seasons" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rivals" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Roster" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Draft" })).toBeInTheDocument();
    expect(screen.getByText("Season history")).toBeInTheDocument();
    expect(screen.getAllByText("Champion").length).toBeGreaterThan(0);
    expect(screen.getByText(/Regular · 1-0/)).toBeInTheDocument();
  });

  it("shows H2H as the regular line when the league has no median", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    renderProfile(<ManagerProfilePage />);
    await screen.findByRole("heading", { name: "Mike" });

    const panel = document.getElementById("seasons-panel");
    expect(panel).toBeTruthy();
    expect(panel?.textContent).toMatch(/Regular · 1-0/);
    expect(panel?.textContent).not.toMatch(/Overall/);
    expect(panel?.textContent).not.toMatch(/Median/);
  });

  it("uses overall record on the regular line when a year used league median", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...profilePayload,
          career: {
            ...profilePayload.career,
            medianRecord: { wins: 1, losses: 0, ties: 0 },
          },
          seasonHistory: [
            {
              ...profilePayload.seasonHistory[0],
              record: { wins: 1, losses: 0, ties: 0 },
              medianRecord: { wins: 1, losses: 0, ties: 0 },
              overallRecord: { wins: 2, losses: 0, ties: 0 },
            },
          ],
        }),
      }),
    );

    renderProfile(<ManagerProfilePage />);
    await screen.findByRole("heading", { name: "Mike" });

    const panel = document.getElementById("seasons-panel");
    expect(panel?.textContent).toMatch(/Regular · 2-0/);
  });

  it("opens rivals with nemesis, soft spot, and denser ledger rows", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    const user = userEvent.setup();
    renderProfile(<ManagerProfilePage />);
    await screen.findByRole("heading", { name: "Mike" });
    await user.click(screen.getByRole("button", { name: "Rivals" }));

    expect(screen.getByText("Nemesis")).toBeInTheDocument();
    expect(screen.getByText("Soft spot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All series" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Current" })).not.toBeInTheDocument();
    expect(screen.getByText("10 meetings · streak W3")).toBeInTheDocument();
    expect(screen.getByText("80% · PO 2-0")).toBeInTheDocument();
    expect(screen.getByText("Rivalry")).toBeInTheDocument();
    expect(screen.queryByText("6 meetings · streak L2")).not.toBeInTheDocument();
    expect(screen.getByText("Dana")).toBeInTheDocument();
    expect(screen.getByText(/One-sided/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Playoff" }));
    expect(screen.getByText("2 playoff games")).toBeInTheDocument();
    expect(screen.getByText("1 playoff game")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByText("10 meetings · streak W3")).not.toBeInTheDocument();
    expect(screen.queryByText("80% · PO 2-0")).not.toBeInTheDocument();
  });

  it("opens the roster as a depth chart without kicker or D/ST when the league has none", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    const user = userEvent.setup();
    renderProfile(<ManagerProfilePage />);
    await screen.findByRole("heading", { name: "Mike" });
    await user.click(screen.getByRole("button", { name: /Roster/ }));

    expect(screen.getByText("WR")).toBeInTheDocument();
    const row = document.getElementById("roster-panel");
    expect(row?.textContent).toMatch(/Jefferson[\s\S]*Lance/);
    expect(screen.queryByText("K")).not.toBeInTheDocument();
    expect(screen.queryByText("D/ST")).not.toBeInTheDocument();
    expect(screen.queryByText("Most rostered")).not.toBeInTheDocument();
  });

  it("opens the draft tab from the tab query", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    renderProfile(<ManagerProfilePage />, "/leagues/100/managers/111111111?tab=draft");

    expect(await screen.findByText("Malik Nabers")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Draft/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("opens draft with first-round history and a most-rostered tab", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => profilePayload,
      }),
    );

    const user = userEvent.setup();
    renderProfile(<ManagerProfilePage />);
    await screen.findByRole("heading", { name: "Mike" });
    await user.click(screen.getByRole("button", { name: /Draft/ }));

    expect(screen.getByText("1.03")).toBeInTheDocument();
    expect(screen.getByText("Malik Nabers")).toBeInTheDocument();
    expect(screen.getByText("No 1st rd pick")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Most rostered/ }));
    expect(screen.getByText("Tom Brady")).toBeInTheDocument();
    expect(screen.getByText("#5")).toBeInTheDocument();
    expect(screen.getByText("Travis Kelce")).toBeInTheDocument();
  });

  it("shows alumni messaging without a current roster", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...profilePayload,
          membershipStatus: "former",
          currentRoster: null,
          championships: 0,
          awards: [],
          career: { ...profilePayload.career, championships: 0 },
        }),
      }),
    );

    const user = userEvent.setup();
    renderProfile(<ManagerProfilePage />);

    expect(await screen.findByLabelText("Alumni")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Roster" }));
    expect(screen.getByText(/No roster is shown for alumni/i)).toBeInTheDocument();
  });

  it("does not call an unstarted year a missed playoffs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...profilePayload,
          seasonHistory: [
            {
              season: "2026",
              leagueSeasonId: "200",
              record: { wins: 0, losses: 0, ties: 0 },
              playoffRecord: { wins: 0, losses: 0, ties: 0 },
              medianRecord: null,
              overallRecord: { wins: 0, losses: 0, ties: 0 },
              finish: null,
              playoffAppearance: false,
              championship: false,
              runnerUp: false,
              playoffField: false,
              status: "pre_draft",
              isCurrentSeason: true,
              teamName: "Mike FC",
              displayName: "Mike",
              username: "mike",
              pointsFor: 0,
            },
            ...profilePayload.seasonHistory,
          ],
        }),
      }),
    );

    renderProfile(<ManagerProfilePage />);

    expect((await screen.findAllByText("Upcoming")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Missed playoffs")).not.toBeInTheDocument();
  });
});
