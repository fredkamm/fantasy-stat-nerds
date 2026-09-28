import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { AppShell } from "./AppShell";
import { leagueChromeForPath } from "./shell/leagueChromePath";
import { LeagueShell } from "./LeagueShell";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderLeague() {
  render(
    <MemoryRouter initialEntries={["/leagues/100"]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="leagues/:leagueId" element={<LeagueShell />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function installFetch(summary: () => Promise<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const url =
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/api/me"))
        return Promise.resolve(new Response(null, { status: 401 }));
      if (url.endsWith("/api/leagues/100")) return summary();
      return Promise.resolve(new Response("{}", { status: 404 }));
    }),
  );
}

describe("leagueChromeForPath", () => {
  const league = { leagueId: "123" };

  it("does not treat a longer id as the same league", () => {
    expect(leagueChromeForPath("/leagues/1234", league)).toBeNull();
    expect(leagueChromeForPath("/leagues/123", league)).toBe(league);
    expect(leagueChromeForPath("/leagues/123/seasons", league)).toBe(league);
  });
});

describe("league header chrome", () => {
  it("shows a header skeleton while the league is loading", () => {
    installFetch(() => new Promise(() => undefined));
    renderLeague();
    const header = screen.getByRole("banner");
    expect(header.querySelectorAll(".animate-pulse")).toHaveLength(3);
    expect(screen.queryByText("League")).not.toBeInTheDocument();
  });

  it("shows the League title when the league fails to load", async () => {
    installFetch(() =>
      Promise.resolve(
        Response.json({ error: "not_found", message: "missing" }, { status: 404 }),
      ),
    );
    renderLeague();
    const header = screen.getByRole("banner");
    expect(await screen.findByText("League")).toBeInTheDocument();
    expect(header.querySelectorAll(".animate-pulse")).toHaveLength(0);
  });
});
