import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ManagerIdentityBadges } from "./ManagerIdentityBadges";

afterEach(() => {
  cleanup();
});

describe("ManagerIdentityBadges", () => {
  it("keeps the year span next to season count", () => {
    render(
      <ManagerIdentityBadges seasons={["2022", "2023", "2024"]} />,
    );

    expect(screen.getByLabelText("3 seasons · 2022–2024")).toBeInTheDocument();
    expect(screen.getByText("Seasons")).toBeInTheDocument();
    expect(screen.getByText("2022–2024")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("labels co-owner years without a pill", () => {
    render(
      <ManagerIdentityBadges
        seasons={["2024"]}
        coOwnerSeasons={["2023"]}
      />,
    );

    expect(screen.getByLabelText("1 season · 2024")).toBeInTheDocument();
    expect(screen.getByLabelText("Co-owner · 2023")).toBeInTheDocument();
    expect(screen.getByText("Co-owner")).toBeInTheDocument();
  });
});
