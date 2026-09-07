import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { DraftPage } from "./DraftPage";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import { LeagueOverviewContext } from "../../lib/league/leagueOverviewContextObject";
import { LeagueSummaryProvider } from "../../lib/league/LeagueSummaryProvider";
import type { LeagueSummaryResponse } from "../../../shared/api/discovery";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
    leagueType: "Redraft",
    previousLeagueSeasonId: null,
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
  managerDraftHistory: [
    {
      manager: {
        managerId: "111111111",
        displayName: "Mike",
        username: "mike",
        rosterSlotId: 1,
        franchiseId: null,
        teamName: "Mike FC",
      },
      membershipStatus: "current",
      seasonsInLeague: 1,
      mostFrequentlyDraftedPlayers: [
        {
          playerId: "4046",
          fullName: "Patrick Mahomes",
          position: "QB",
          timesDrafted: 1,
          seasons: ["2024"],
        },
        {
          playerId: "6794",
          fullName: "Justin Jefferson",
          position: "WR",
          timesDrafted: 1,
          seasons: ["2024"],
        },
      ],
    },
    {
      manager: {
        managerId: "222222222",
        displayName: "Tony",
        username: "tony",
        rosterSlotId: 2,
        franchiseId: null,
        teamName: "Tony FC",
      },
      membershipStatus: "former",
      seasonsInLeague: 2,
      mostFrequentlyDraftedPlayers: [],
    },
  ],
  futurePickLineage: [],
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function HubWrapper({ children }: { children: ReactNode }) {
  return (
    <LeagueOverviewContext.Provider
      value={{ overview: null, error: null, loading: false, reload: () => {} }}
    >
      <LeagueSummaryProvider value={summary}>
        <MemoryRouter initialEntries={["/leagues/100/draft"]}>
          <Routes>
            <Route path="/leagues/:leagueId/draft" element={children} />
          </Routes>
        </MemoryRouter>
      </LeagueSummaryProvider>
    </LeagueOverviewContext.Provider>
  );
}

describe("DraftPage", () => {
  it("renders current and alumni draft cards", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => hubPayload,
      }),
    );

    render(
      <HubWrapper>
        <DraftPage />
      </HubWrapper>,
    );

    expect(await screen.findByRole("link", { name: "Open Mike profile" })).toBeTruthy();
    expect(screen.getByText("Current (1)")).toBeTruthy();
    expect(screen.getByText("Alumni (1)")).toBeTruthy();
    expect(screen.getByText("Patrick Mahomes")).toBeTruthy();
    expect(screen.getByText("Justin Jefferson")).toBeTruthy();
    expect(screen.getByText("QB · 2024")).toBeTruthy();
    expect(screen.getByText("WR · 2024")).toBeTruthy();
    expect(screen.getAllByText("Most drafted").length).toBeGreaterThan(0);
    expect(screen.queryByText("Seasons")).toBeNull();
    expect(screen.getByText("Tony")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show alumni" })).toBeNull();
    expect(screen.queryByText("Draft history")).toBeNull();
    expect(screen.queryByText("Future pick lineage")).toBeNull();
    expect(screen.queryByText("Coming soon.")).toBeNull();
  });

  it("shows only future pick lineage for dynasty leagues", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...hubPayload,
          league: { ...hubPayload.league, leagueType: "Dynasty" },
        }),
      }),
    );

    render(
      <HubWrapper>
        <DraftPage />
      </HubWrapper>,
    );

    expect(await screen.findByText("Future pick lineage")).toBeTruthy();
    expect(screen.getByText("Coming soon.")).toBeTruthy();
    expect(screen.queryByText("Current (1)")).toBeNull();
    expect(screen.queryByText("Alumni (1)")).toBeNull();
    expect(screen.queryByRole("link", { name: "Open Mike profile" })).toBeNull();
  });

  it("hides alumni who were only co-owners", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...hubPayload,
          managerDraftHistory: [
            ...hubPayload.managerDraftHistory,
            {
              manager: {
                managerId: "444444444",
                displayName: "Matt",
                username: "taitmatt13",
                rosterSlotId: 4,
                franchiseId: null,
                teamName: null,
              },
              membershipStatus: "former",
              seasonsInLeague: 0,
              mostFrequentlyDraftedPlayers: [],
            },
          ],
        }),
      }),
    );

    render(
      <HubWrapper>
        <DraftPage />
      </HubWrapper>,
    );

    expect(await screen.findByText("Alumni (1)")).toBeTruthy();
    expect(screen.getByText("Tony")).toBeTruthy();
    expect(screen.queryByText("Matt")).toBeNull();
    expect(screen.queryByRole("link", { name: "Open Matt profile" })).toBeNull();
  });

  it("pins the focused user first among current managers", async () => {
    rememberFocusUserId("111111111");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...hubPayload,
          managerDraftHistory: [
            {
              manager: {
                managerId: "333333333",
                displayName: "Sam",
                username: "sam",
                rosterSlotId: 3,
                franchiseId: null,
                teamName: "Sam FC",
              },
              membershipStatus: "current",
              seasonsInLeague: 1,
              mostFrequentlyDraftedPlayers: [],
            },
            ...hubPayload.managerDraftHistory,
          ],
        }),
      }),
    );

    render(
      <HubWrapper>
        <DraftPage />
      </HubWrapper>,
    );

    expect(await screen.findByText("Current (2)")).toBeTruthy();
    const current = screen.getByText("Current (2)").closest("section");
    const links = current!.querySelectorAll("a[aria-label^='Open ']");
    expect(links[0]?.getAttribute("aria-label")).toBe("Open Mike profile");
  });
});
