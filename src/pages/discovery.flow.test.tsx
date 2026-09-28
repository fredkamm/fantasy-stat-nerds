import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import { LeaguesPanel } from "../components/discovery/LeaguesPanel";
import { AuthContext } from "../lib/auth/authContextObject";
import { HomePage } from "../pages/home/HomePage";
import { UserProfilePage } from "../pages/user/UserProfilePage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("username discovery UI", () => {
  it("shows invalid input without calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Sleeper username" }),
      "bad user!",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText(/letters, numbers/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("navigates to stable user id after successful lookup", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            managerId: "12345",
            username: "fredkamm",
            displayName: "Fred",
            avatar: null,
            avatarUrl: null,
          },
          nflSeason: "2026",
          previousNflSeason: "2025",
          leagues: [
            {
              leagueSeasonId: "999",
              name: "Dynasty League",
              season: "2026",
              status: "in_season",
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
          ],
          notes: [],
        }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/users/:userId" element={<div>User 12345</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Sleeper username" }),
      "fredkamm",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("User 12345")).toBeInTheDocument();
  });

  it("shows not-found on the home form", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: "not_found", message: "not found" }),
      }),
    );

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Sleeper username" }),
      "nobodyhere",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText(/No Sleeper user found/i)).toBeInTheDocument();
  });

  it("loads user profile leagues by user id route", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            managerId: "12345",
            username: "fredkamm",
            displayName: "Fred",
            avatar: null,
            avatarUrl: null,
          },
          nflSeason: "2026",
          previousNflSeason: "2025",
          leagues: [
            {
              leagueSeasonId: "999",
              name: "Dynasty League",
              season: "2026",
              status: "in_season",
              sport: "nfl",
              totalRosters: 12,
              avatar: null,
              avatarUrl: null,
              leagueType: "Dynasty",
              previousLeagueSeasonId: null,
              displayOrder: null,
              fromAdjacentSeason: false,
              seasonsParticipated: 2,
              leagueAgeYears: 4,
              championships: 2,
              runnerUpFinishes: 1,
              participationSeasons: ["2023", "2024", "2025", "2026"],
              receptionScoring: "PPR",
              isSuperflex: true,
              isTePremium: true,
            },
          ],
          notes: [],
          scope: "current_rosters",
          coverage: {
            leaguesDiscovered: 1,
            leaguesLoaded: 1,
            leaguesFailed: 0,
            failedLeagueIds: [],
            disclosure: null,
          },
          summary: { uniquePlayers: 1, leaguesWithRoster: 1 },
          shares: [
            {
              playerId: "4046",
              fullName: "Justin Jefferson",
              position: "WR",
              team: "MIN",
              shareCount: 1,
              portfolioPercentage: 1,
              leagues: [
                { leagueSeasonId: "999", name: "Dynasty League", season: "2026" },
              ],
              metadataMissing: false,
            },
          ],
        }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/users/12345"]}>
        <Routes>
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "fredkamm" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Profile stats" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Leagues" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("heading", { name: "Dynasty League" })).toBeInTheDocument();
    expect(screen.getByText("4 seasons • 12 teams • PPR · TEP")).toBeInTheDocument();
    expect(screen.getByText("Titles")).toBeInTheDocument();
    expect(screen.getByText("Years")).toBeInTheDocument();
    expect(screen.getByText("2nds")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getAllByText("1").length).toBeGreaterThan(0);
    expect(screen.queryByText("SF")).not.toBeInTheDocument();
    expect(screen.queryByText("Keeper")).not.toBeInTheDocument();
    expect(screen.queryByText("2026")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open league" })).toHaveAttribute(
      "href",
      "/leagues/999",
    );
    expect(screen.getByText("In season")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "League type" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sort:/ })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Portfolio" }));
    expect(screen.getByRole("tab", { name: "Portfolio" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("heading", { name: "Current player portfolio" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Justin Jefferson").length).toBeGreaterThan(0);
  });

  it("filters leagues by type on the profile page", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            managerId: "12345",
            username: "fredkamm",
            displayName: "Fred",
            avatar: null,
            avatarUrl: null,
          },
          nflSeason: "2026",
          previousNflSeason: "2025",
          leagues: [
            {
              leagueSeasonId: "200",
              name: "Dynasty League",
              season: "2026",
              status: "in_season",
              sport: "nfl",
              totalRosters: 12,
              avatar: null,
              avatarUrl: null,
              leagueType: "Dynasty",
              displayOrder: 2,
              previousLeagueSeasonId: "900",
              fromAdjacentSeason: false,
              seasonsParticipated: 3,
              leagueAgeYears: 5,
              championships: 1,
              runnerUpFinishes: 0,
              participationSeasons: null,
              receptionScoring: "PPR",
              isSuperflex: true,
              isTePremium: true,
            },
            {
              leagueSeasonId: "400",
              name: "Redraft League",
              season: "2026",
              status: "complete",
              sport: "nfl",
              totalRosters: 10,
              avatar: null,
              avatarUrl: null,
              leagueType: "Redraft",
              displayOrder: 1,
              previousLeagueSeasonId: "100",
              fromAdjacentSeason: false,
              seasonsParticipated: 1,
              leagueAgeYears: 1,
              championships: 0,
              runnerUpFinishes: 0,
              participationSeasons: null,
              receptionScoring: "Standard",
              isSuperflex: false,
              isTePremium: false,
            },
          ],
          notes: [],
          scope: "current_rosters",
          coverage: {
            leaguesDiscovered: 2,
            leaguesLoaded: 2,
            leaguesFailed: 0,
            failedLeagueIds: [],
            disclosure: null,
          },
          summary: { uniquePlayers: 0, leaguesWithRoster: 0 },
          shares: [],
        }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/users/12345"]}>
        <Routes>
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Dynasty League" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Redraft League" })).toBeInTheDocument();

    const redraftChip = screen.getByRole("button", { name: /^Redraft/ });
    await user.click(redraftChip);
    expect(redraftChip).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.queryByRole("heading", { name: "Dynasty League" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Redraft League" })).toBeInTheDocument();
    expect(screen.getByText(/^1 of 2 leagues$/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^All/ }));
    expect(screen.getByRole("button", { name: /Sort:/ })).toHaveAccessibleName(
      "Sort: Sleeper order",
    );
    const sleeperHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(sleeperHeadings[0]).toHaveTextContent("Redraft League");
    expect(sleeperHeadings[1]).toHaveTextContent("Dynasty League");

    await user.click(screen.getByRole("button", { name: /Sort:/ }));
    expect(screen.getByRole("button", { name: /Sort:/ })).toHaveAccessibleName(
      "Sort: Oldest first",
    );
    const oldestHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(oldestHeadings[0]).toHaveTextContent("Dynasty League");
    expect(oldestHeadings[1]).toHaveTextContent("Redraft League");

    await user.click(screen.getByRole("button", { name: /Sort:/ }));
    expect(screen.getByRole("button", { name: /Sort:/ })).toHaveAccessibleName(
      "Sort: Newest first",
    );
    const newestHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(newestHeadings[0]).toHaveTextContent("Redraft League");
    expect(newestHeadings[1]).toHaveTextContent("Dynasty League");
  });

  it("shows empty leagues state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: {
            managerId: "12345",
            username: "solo",
            displayName: "Solo",
            avatar: null,
            avatarUrl: null,
          },
          nflSeason: "2026",
          previousNflSeason: "2025",
          leagues: [],
          notes: [],
          scope: "current_rosters",
          coverage: {
            leaguesDiscovered: 0,
            leaguesLoaded: 0,
            leaguesFailed: 0,
            failedLeagueIds: [],
            disclosure: null,
          },
          summary: { uniquePlayers: 0, leaguesWithRoster: 0 },
          shares: [],
        }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/users/12345"]}>
        <Routes>
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/No NFL leagues found/i)).toBeInTheDocument();
  });

  it("shows unavailable Sleeper error on profile", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: "unavailable", message: "down" }),
      }),
    );

    render(
      <MemoryRouter initialEntries={["/users/12345"]}>
        <Routes>
          <Route path="/users/:userId" element={<UserProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Sleeper unavailable/i)).toBeInTheDocument();
  });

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
