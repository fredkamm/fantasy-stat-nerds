import { describe, expect, it } from "vitest";
import { formatSeasonSpan } from "./seasons";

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
