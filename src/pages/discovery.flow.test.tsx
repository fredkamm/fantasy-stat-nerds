import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import { LeaguesPanel } from "../components/discovery/LeaguesPanel";
import { AuthContext } from "../lib/auth/authContextObject";

afterEach(() => {
  cleanup();
});

describe("username discovery UI", () => {
  it("shows five leagues and a sign-in prompt when signed out", () => {
    render(
      <MemoryRouter>
        <LeaguesPanel leagues={sixLeagues()} notes={[]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "League 1" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "League 3" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "League 4" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "League 6" })).not.toBeInTheDocument();
    const faded = document.querySelector("[inert]");
    expect(faded?.textContent).toContain("League 4");
    expect(faded?.textContent).toContain("League 5");
    expect(faded?.textContent).not.toContain("League 6");
    expect(
      screen.getByRole("heading", { name: "Sign in to view more" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^All/ })).toHaveTextContent("6");
  });

  it("shows every league when signed in", () => {
    render(
      <AuthContext.Provider
        value={{
          status: "signedIn",
          me: null,
          refresh: async () => null,
          signOut: async () => {},
          clearLocal: () => {},
        }}
      >
        <MemoryRouter>
          <LeaguesPanel leagues={sixLeagues()} notes={[]} />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByRole("heading", { name: "League 6" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Sign in to view more" }),
    ).not.toBeInTheDocument();
  });
});

function sixLeagues(): DiscoveryLeagueCard[] {
  return Array.from({ length: 6 }, (_, index) => ({
    leagueSeasonId: String(index + 1),
    name: `League ${index + 1}`,
    season: "2026",
    status: "in_season",
    sport: "nfl",
    totalRosters: 12,
    avatar: null,
    avatarUrl: null,
    leagueType: "Dynasty",
    displayOrder: index + 1,
    previousLeagueSeasonId: null,
    fromAdjacentSeason: false,
    seasonsParticipated: 1,
    leagueAgeYears: 1,
    championships: 0,
    runnerUpFinishes: 0,
    participationSeasons: null,
    receptionScoring: "PPR",
    isSuperflex: false,
    isTePremium: false,
  }));
}
