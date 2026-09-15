import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { LeagueHeader } from "./LeagueHeader";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import { LeagueOverviewContext } from "../../lib/league/leagueOverviewContextObject";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

function renderHeader() {
  return render(
    <MemoryRouter>
      <LeagueOverviewContext.Provider
        value={{ overview: null, error: null, loading: false, reload: () => {} }}
      >
        <LeagueHeader name="The Big Dynasty League" season="2026" leagueType="Keeper" />
      </LeagueOverviewContext.Provider>
    </MemoryRouter>,
  );
}

describe("LeagueHeader breadcrumb", () => {
  it("links Leagues back to the focused user's profile", () => {
    rememberFocusUserId("12345");
    renderHeader();

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Leagues" })).toHaveAttribute(
      "href",
      "/users/12345",
    );
    expect(
      screen.getByRole("heading", { name: "The Big Dynasty League" }),
    ).toBeInTheDocument();
  });

  it("falls back to Search when no user was looked up this tab", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Search" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Leagues" })).not.toBeInTheDocument();
  });
});
