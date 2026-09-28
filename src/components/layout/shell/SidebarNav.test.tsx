import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { type LeagueChrome } from "./leagueChrome";
import { LeagueChromeProvider } from "./LeagueChromeProvider";
import { SidebarNav } from "./SidebarNav";

afterEach(() => {
  cleanup();
});

const league: LeagueChrome = {
  leagueId: "100",
  name: "Mock Dynasty",
  leagueType: "Dynasty",
  totalRosters: 12,
};

function renderSidebar(path: string, chrome: LeagueChrome | null = null) {
  return render(
    <LeagueChromeProvider initial={chrome}>
      <MemoryRouter initialEntries={[path]}>
        <SidebarNav />
      </MemoryRouter>
    </LeagueChromeProvider>,
  );
}

describe("SidebarNav", () => {
  it("shows the signed-out home shell", () => {
    renderSidebar("/");

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "/tools");
    expect(screen.getByText(/My leagues and league pages show up/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    expect(
      screen.queryByRole("navigation", { name: "League sections" }),
    ).not.toBeInTheDocument();
  });

  it("shows league section links for the open league", () => {
    renderSidebar("/leagues/100/h2h", league);

    expect(screen.getByText("Mock Dynasty")).toBeInTheDocument();
    expect(screen.getByText("Dynasty · 12 teams")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      "/leagues/100",
    );
    expect(screen.getByRole("link", { name: "H2H / Rivalries" })).toHaveAttribute(
      "href",
      "/leagues/100/h2h",
    );
    expect(
      screen.queryByText(/My leagues and league pages show up/i),
    ).not.toBeInTheDocument();
  });

  it("shows soon labels for tools that are not Lineup", () => {
    renderSidebar("/tools");

    expect(screen.getByRole("link", { name: "Lineup" })).toHaveAttribute(
      "href",
      "/tools/lineup",
    );
    expect(screen.getByRole("button", { name: /Injuries/i })).toBeDisabled();
    expect(screen.getAllByText("SOON").length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/My leagues and league pages show up/i),
    ).not.toBeInTheDocument();
  });
});
