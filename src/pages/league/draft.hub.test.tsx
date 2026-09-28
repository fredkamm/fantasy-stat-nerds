import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  it("renders current loyalty lists and hides alumni until expanded", async () => {
    const user = userEvent.setup();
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
    const alumniToggle = screen.getByRole("button", { name: "Alumni (1)" });
    expect(alumniToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Top repeat")).toBeTruthy();
    expect(screen.getByText("×1")).toBeTruthy();
    expect(screen.getByText("Patrick Mahomes")).toBeTruthy();
    expect(screen.getByText("Justin Jefferson")).toBeTruthy();
    expect(screen.getByText("QB · 2024")).toBeTruthy();
    expect(screen.getByText("WR · 2024")).toBeTruthy();
    expect(screen.queryByText("Most drafted")).toBeNull();
    expect(screen.queryByText("Tony")).toBeNull();

    await user.click(alumniToggle);
    expect(alumniToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Tony")).toBeTruthy();
    expect(screen.getByText("No repeat draft history yet.")).toBeTruthy();
  });

  it("shows recent first-round picks on dynasty and links to the draft tab", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...hubPayload,
          league: { ...hubPayload.league, leagueType: "Dynasty" },
          managerDraftHistory: hubPayload.managerDraftHistory.map((row) =>
            row.manager.managerId === "111111111"
              ? {
                  ...row,
                  firstRoundDrafts: [
                    {
                      draftId: "d-2026",
                      season: "2026",
                      leagueSeasonId: "106",
                      draftType: "linear",
                      picks: [
                        {
                          pickNo: 1,
                          draftSlot: 1,
                          playerId: "9999",
                          fullName: "Jeremiyah Love",
                          position: "RB",
                          team: "ARI",
                        },
                      ],
                    },
                    {
                      draftId: "d-2025",
                      season: "2025",
                      leagueSeasonId: "105",
                      draftType: "linear",
                      picks: [],
                    },
                    {
                      draftId: "d-2024",
                      season: "2024",
                      leagueSeasonId: "104",
                      draftType: "linear",
                      picks: [
                        {
                          pickNo: 4,
                          draftSlot: 4,
                          playerId: "9509",
                          fullName: "Brock Bowers",
                          position: "TE",
                          team: "LV",
                        },
                      ],
                    },
                    {
                      draftId: "d-2023",
                      season: "2023",
                      leagueSeasonId: "103",
                      draftType: "linear",
                      picks: [
                        {
                          pickNo: 2,
                          draftSlot: 2,
                          playerId: "9226",
                          fullName: "Jahmyr Gibbs",
                          position: "RB",
                          team: "DET",
                        },
                      ],
                    },
                  ],
                }
              : { ...row, firstRoundDrafts: [] },
          ),
        }),
      }),
    );

    render(
      <HubWrapper>
        <DraftPage />
      </HubWrapper>,
    );

    expect(await screen.findByRole("link", { name: "Open Mike profile" })).toBeTruthy();
    expect(screen.queryByText("Top repeat")).toBeNull();
    expect(screen.queryByText("Patrick Mahomes")).toBeNull();
    expect(screen.getByText("2026")).toBeTruthy();
    expect(screen.getByText("Jeremiyah Love")).toBeTruthy();
    expect(screen.getByText("No 1st rd pick")).toBeTruthy();
    expect(screen.getByText("Brock Bowers")).toBeTruthy();
    expect(screen.queryByText("Jahmyr Gibbs")).toBeNull();
    expect(screen.getByRole("link", { name: "View more" })).toHaveAttribute(
      "href",
      "/leagues/100/managers/111111111?tab=draft",
    );
    expect(screen.getByText("Future pick lineage")).toBeTruthy();
    expect(screen.getByText("Coming soon.")).toBeTruthy();
  });

  it("hides alumni who were only co-owners", async () => {
    const user = userEvent.setup();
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

    await user.click(await screen.findByRole("button", { name: "Alumni (1)" }));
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

    expect(await screen.findByRole("link", { name: "Open Mike profile" })).toBeTruthy();
    const links = screen.getAllByRole("link", { name: /Open .+ profile/ });
    expect(links[0]).toHaveAttribute("aria-label", "Open Mike profile");
  });
});
