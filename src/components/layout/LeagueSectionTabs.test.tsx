import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { LeagueSectionTabs } from "./LeagueSectionTabs";

afterEach(() => {
  cleanup();
});

function renderTabs(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/leagues/:leagueId/*"
          element={<LeagueSectionTabs leagueId="100" />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("LeagueSectionTabs", () => {
  it("keeps the parent tab active on a nested or related route", () => {
    const { unmount } = renderTabs("/leagues/100/seasons/2024");
    expect(screen.getByRole("link", { name: "Seasons" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    unmount();

    renderTabs("/leagues/100/managers/mike");
    expect(screen.getByRole("link", { name: "Leaguemates" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
