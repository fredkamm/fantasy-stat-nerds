import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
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

    await user.type(screen.getByRole("textbox", { name: "Sleeper username" }), "bad user!");
    await user.click(screen.getByRole("button", { name: "Look up user" }));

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
              fromAdjacentSeason: false,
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

    await user.type(screen.getByRole("textbox", { name: "Sleeper username" }), "fredkamm");
    await user.click(screen.getByRole("button", { name: "Look up user" }));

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

    await user.type(screen.getByRole("textbox", { name: "Sleeper username" }), "nobodyhere");
    await user.click(screen.getByRole("button", { name: "Look up user" }));

    expect(
      await screen.findByText(/No Sleeper user found/i),
    ).toBeInTheDocument();
  });

  it("loads user profile leagues by user id route", async () => {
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
              fromAdjacentSeason: false,
            },
          ],
          notes: [],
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

    expect(await screen.findByRole("heading", { name: "Fred" })).toBeInTheDocument();
    expect(screen.getByText("Dynasty League")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open league" })).toHaveAttribute(
      "href",
      "/leagues/999",
    );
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
});
