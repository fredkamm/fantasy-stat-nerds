import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { LeagueNav } from "./LeagueNav";

const originalClientWidth = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "clientWidth",
);
const originalScrollWidth = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollWidth",
);

afterEach(() => {
  cleanup();
  restoreOverflow();
});

function renderNav(path = "/leagues/100") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/leagues/:leagueId/*" element={<LeagueNav leagueId="100" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LeagueNav", () => {
  it("renders section links when the tab row fits", () => {
    mockOverflow(false);
    renderNav();

    expect(
      screen.getByRole("navigation", { name: "League sections" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      "/leagues/100",
    );
    expect(screen.getByRole("link", { name: "H2H / Rivalries" })).toHaveAttribute(
      "href",
      "/leagues/100/h2h",
    );
    expect(screen.queryByRole("button", { name: "Overview" })).not.toBeInTheDocument();
  });

  it("outlines Leaguemates on a manager profile without the full selected fill", () => {
    mockOverflow(false);
    renderNav("/leagues/100/managers/mike");

    const leaguemates = screen.getByRole("link", { name: "Leaguemates" });
    expect(leaguemates.className).toContain("ring-inset");
    expect(leaguemates.className).not.toContain("shadow-glow");
  });

  it("labels the compact trigger Leaguemates on a manager profile", () => {
    mockOverflow(true);
    renderNav("/leagues/100/managers/mike");

    expect(screen.getByRole("button", { name: "Leaguemates" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Go to" })).not.toBeInTheDocument();
  });

  it("outlines the compact trigger instead of filling it", () => {
    mockOverflow(true);
    renderNav();

    const trigger = screen.getByRole("button", { name: "Overview" });
    expect(trigger.className).toContain("ring-inset");
    expect(trigger.className).not.toContain("shadow-glow");
  });

  it("collapses into a dropdown when the tab row overflows", async () => {
    const user = userEvent.setup();
    mockOverflow(true);
    renderNav("/leagues/100/h2h");

    const trigger = screen.getByRole("button", { name: "H2H / Rivalries" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Playoffs" })).not.toBeInTheDocument();

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Playoffs" })).toHaveAttribute(
      "href",
      "/leagues/100/playoffs",
    );
  });
});

function mockOverflow(compact: boolean) {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return compact ? 320 : 1200;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    get() {
      return compact ? 800 : 400;
    },
  });
}

function restoreOverflow() {
  if (originalClientWidth) {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", originalClientWidth);
  }
  if (originalScrollWidth) {
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", originalScrollWidth);
  }
}
