import { describe, expect, it } from "vitest";
import { formatLeagueAge, formatManagerTenure, formatSeasonSpan } from "./seasons";

describe("formatSeasonSpan", () => {
  it("collapses a continuous span", () => {
    expect(
      formatSeasonSpan(["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"]),
    ).toBe("2019–2026");
  });

  it("keeps gaps as separate ranges", () => {
    expect(formatSeasonSpan(["2019", "2020", "2022", "2023", "2025"])).toBe(
      "2019–2020, 2022–2023, 2025",
    );
  });

  it("handles a single season", () => {
    expect(formatSeasonSpan(["2024"])).toBe("2024");
  });
});

describe("formatLeagueAge", () => {
  it("labels league age as season count", () => {
    expect(formatLeagueAge(1)).toBe("1 season");
    expect(formatLeagueAge(5)).toBe("5 seasons");
  });
});

describe("formatManagerTenure", () => {
  it("puts season count and span on one line", () => {
    expect(formatManagerTenure(["2024", "2025"], [])).toBe("2 seasons · 2024–2025");
  });

  it("appends co-owner years when present", () => {
    expect(formatManagerTenure(["2024"], ["2023"])).toBe(
      "1 season · 2024 · Co-owner 2023",
    );
  });

  it("returns null when the manager has no tenure", () => {
    expect(formatManagerTenure([], [])).toBeNull();
    expect(formatManagerTenure(undefined, undefined)).toBeNull();
  });
});
