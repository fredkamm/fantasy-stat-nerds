import { describe, expect, it } from "vitest";
import { formatOrdinal, formatLeagueAge, formatSeasonSpan, formatSeasonTenure } from "./seasons";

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

describe("formatOrdinal", () => {
  it("uses st/nd/rd/th with teen exceptions", () => {
    expect(formatOrdinal(1)).toBe("1st");
    expect(formatOrdinal(2)).toBe("2nd");
    expect(formatOrdinal(3)).toBe("3rd");
    expect(formatOrdinal(4)).toBe("4th");
    expect(formatOrdinal(11)).toBe("11th");
    expect(formatOrdinal(12)).toBe("12th");
    expect(formatOrdinal(13)).toBe("13th");
    expect(formatOrdinal(21)).toBe("21st");
    expect(formatOrdinal(22)).toBe("22nd");
  });
});

describe("formatSeasonTenure", () => {
  it("labels manager tenure as an ordinal year", () => {
    expect(formatSeasonTenure(1)).toBe("1st year");
    expect(formatSeasonTenure(2)).toBe("2nd year");
    expect(formatSeasonTenure(3)).toBe("3rd year");
  });
});

describe("formatLeagueAge", () => {
  it("labels league age as season count", () => {
    expect(formatLeagueAge(1)).toBe("1 season");
    expect(formatLeagueAge(5)).toBe("5 seasons");
  });
});
