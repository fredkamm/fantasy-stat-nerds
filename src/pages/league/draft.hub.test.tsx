import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { DraftPage } from "./DraftPage";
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
  futurePickLineage: [
    {
      season: "2026",
      round: 1,
      originalFranchise: {
        managerId: "111111111",
        displayName: "Mike",
        username: "mike",
        rosterSlotId: 1,
        franchiseId: null,
        teamName: null,
      },
      transfers: [],
      finalDraftingFranchise: {
        managerId: "222222222",
        displayName: "Tony",
        username: "tony",
        rosterSlotId: 2,
        franchiseId: null,
        teamName: null,
      },
      selectedPlayer: null,
      selectedPickNo: null,
      draftId: null,
      unresolved: false,
      unresolvedReason: null,
    },
  ],
  warnings: [],
  partialData: false,
  requestSummary: { totalCalls: 1, uniqueKeys: 1, dedupedHits: 0, entries: [] },
};

function HubWrapper({ children }: { children: ReactNode }) {
  return (
    <LeagueSummaryProvider value={summary}>
      <MemoryRouter initialEntries={["/leagues/100/draft"]}>
        <Routes>
          <Route path="/leagues/:leagueId/draft" element={children} />
        </Routes>
      </MemoryRouter>
    </LeagueSummaryProvider>
  );
}

describe("DraftPage", () => {
  it("renders current members and hides alumni until toggled", async () => {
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

    expect(await screen.findByText("Draft history")).toBeTruthy();
    expect(screen.getByText("Current members (1)")).toBeTruthy();
    expect(screen.getByText("Alumni (1)")).toBeTruthy();
    expect(screen.getAllByText("Mike").length).toBeGreaterThan(0);
    expect(screen.getByText(/Former managers are hidden/)).toBeTruthy();
    // Alumni name only appears in lineage while the alumni table is collapsed.
    expect(screen.getAllByText("Tony")).toHaveLength(1);

    screen.getByRole("button", { name: "Show alumni" }).click();
    expect(await screen.findByRole("button", { name: "Hide alumni" })).toBeTruthy();
    expect(screen.queryByText(/Former managers are hidden/)).toBeNull();
    expect(screen.getAllByText("Tony").length).toBeGreaterThan(1);
  });
});
