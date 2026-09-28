import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { SidebarNav } from "./SidebarNav";

afterEach(() => {
  cleanup();
});

function renderSidebar(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SidebarNav />
    </MemoryRouter>,
  );
}

describe("SidebarNav", () => {
  it("shows app navigation and the signed-out card", () => {
    renderSidebar("/");

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "/tools");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    expect(screen.getByText(/save leagues and unlock Pro tools/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "League sections" }),
    ).not.toBeInTheDocument();
  });

  it("keeps league sections out of the sidebar on a league route", () => {
    renderSidebar("/leagues/100/h2h");

    expect(screen.queryByRole("link", { name: "Overview" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Leaguemates" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Loading league/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lineup/i })).toBeInTheDocument();
    expect(screen.getByText("PRO")).toBeInTheDocument();
  });

  it("shows soon labels for tools that are not Lineup", () => {
    renderSidebar("/tools");

    expect(screen.getByRole("link", { name: /Lineup/i })).toHaveAttribute(
      "href",
      "/tools/lineup",
    );
    expect(screen.getByRole("button", { name: /Injuries/i })).toBeDisabled();
    expect(screen.getAllByText("SOON").length).toBeGreaterThan(0);
  });
});
