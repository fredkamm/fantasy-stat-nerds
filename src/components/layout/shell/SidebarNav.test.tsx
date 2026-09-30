import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import type { DiscoveryLeagueCard } from "../../../../shared/api/discovery";
import type { MeResponse } from "../../../../shared/api/account";
import { AuthProvider } from "../../../lib/auth/AuthProvider";
import { MyLeaguesProvider } from "../../../lib/auth/MyLeaguesProvider";
import { LeagueChromeProvider } from "./LeagueChromeProvider";
import { SidebarNav } from "./SidebarNav";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function league(id: string, name: string): DiscoveryLeagueCard {
  return {
    leagueSeasonId: id,
    name,
    season: "2025",
    status: null,
    sport: "nfl",
    totalRosters: 12,
    avatar: null,
    avatarUrl: null,
    leagueType: null,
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
  };
}

function me(linked: boolean): MeResponse {
  return {
    user: { id: "user-1", email: "ada@example.com", plan: "free" },
    sleeper: linked ? { userId: "99", username: "ada", avatarUrl: null } : null,
    billing: null,
    session: { expiresAt: 1 },
  };
}

function mockAccount(mode: "out" | "unlinked" | "linked") {
  const leagues = Array.from({ length: 7 }, (_, index) =>
    league(`league-${index + 1}`, `League ${index + 1}`),
  );
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/api/me/leagues")) {
      return Response.json({
        user: {
          managerId: "99",
          username: "ada",
          displayName: "ada",
          avatar: null,
          avatarUrl: null,
        },
        nflSeason: "2025",
        previousNflSeason: "2024",
        leagues,
        notes: [],
      });
    }
    if (url.endsWith("/api/me")) {
      if (mode === "out") return new Response("{}", { status: 401 });
      return Response.json(me(mode === "linked"));
    }
    return new Response("{}", { status: 404 });
  });
}

function renderSidebar(
  path: string,
  mode: "out" | "unlinked" | "linked",
  currentLeagueId: string | null = null,
) {
  mockAccount(mode);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LeagueChromeProvider
        initial={
          currentLeagueId
            ? {
                leagueId: currentLeagueId,
                name: "Current",
                leagueType: null,
                totalRosters: null,
                avatarUrl: null,
                firstSeason: null,
              }
            : null
        }
      >
        <AuthProvider>
          <MyLeaguesProvider>
            <SidebarNav />
          </MyLeaguesProvider>
        </AuthProvider>
      </LeagueChromeProvider>
    </MemoryRouter>,
  );
}

describe("SidebarNav", () => {
  it("shows app navigation and the signed-out card", async () => {
    renderSidebar("/", "out");

    expect(await screen.findByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute(
      "href",
      "/tools/lineup",
    );
    expect(screen.getByText(/save leagues and unlock Pro tools/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My leagues" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "League sections" }),
    ).not.toBeInTheDocument();
  });

  it("keeps league sections out of the sidebar on a league route", async () => {
    renderSidebar("/leagues/100/h2h", "out");

    expect(await screen.findByRole("link", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Overview" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Leaguemates" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "H2H" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Loading league/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lineup/i })).toBeInTheDocument();
    expect(screen.getByText("PRO")).toBeInTheDocument();
  });

  it("shows soon labels for tools that are not Lineup", async () => {
    renderSidebar("/tools", "out");

    expect(await screen.findByRole("link", { name: /Lineup/i })).toHaveAttribute(
      "href",
      "/tools/lineup",
    );
    expect(screen.getByRole("link", { name: /Injuries/i })).toHaveAttribute(
      "href",
      "/tools/injuries",
    );
    expect(screen.getAllByText("SOON").length).toBeGreaterThan(0);
  });

  it("shows My leagues without a mini list when Sleeper is not linked", async () => {
    renderSidebar("/my-leagues", "unlinked");

    expect(await screen.findByRole("link", { name: "My leagues" })).toHaveAttribute(
      "href",
      "/my-leagues",
    );
    expect(screen.queryByRole("link", { name: "League 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Account, ada, Free plan" })).toHaveAttribute(
      "href",
      "/account",
    );
  });

  it("shows three leagues, the rest as more, and highlights the current league", async () => {
    renderSidebar("/leagues/league-7", "linked", "league-7");

    expect(await screen.findByRole("link", { name: "+4 more" })).toHaveAttribute(
      "href",
      "/my-leagues",
    );
    expect(screen.getByRole("link", { name: "League 1" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "League 2" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "League 3" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "League 7" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Account, ada, Free plan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("FREE")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Leaguemates" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "H2H" })).not.toBeInTheDocument();
  });
});
