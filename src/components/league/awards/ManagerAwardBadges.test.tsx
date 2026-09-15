import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ManagerAwardBadges } from "./ManagerAwardBadges";

afterEach(() => {
  cleanup();
});

describe("ManagerAwardBadges", () => {
  it("renders nothing when the manager has no awards", () => {
    const { container } = render(<ManagerAwardBadges awards={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows labeled marks and a count when earned more than once", () => {
    render(
      <ManagerAwardBadges
        size="sm"
        awards={[
          { kind: "champion", count: 2, seasons: ["2024", "2022"] },
          {
            kind: "runnerUp",
            count: 5,
            seasons: ["2019", "2020", "2021", "2023", "2025"],
          },
          { kind: "scoringTitle", count: 1, seasons: ["2024"] },
        ]}
      />,
    );

    expect(screen.getByText("Champion")).toBeInTheDocument();
    expect(screen.getByText("Runner-up")).toBeInTheDocument();
    expect(screen.getByText("Top scorer")).toBeInTheDocument();
    expect(screen.getByLabelText("Champion ×2 · 2022, 2024")).toBeInTheDocument();
    expect(screen.getByText("×2")).toBeInTheDocument();
    expect(screen.getByText("×5")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Runner-up ×5 · 2019–2021, 2023, 2025"),
    ).toBeInTheDocument();
  });
});
