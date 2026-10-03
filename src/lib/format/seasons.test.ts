import { describe, expect, it } from "vitest";
import { formatSeasonSpan } from "./seasons";

describe("formatSeasonSpan", () => {
  it("keeps gaps as separate ranges", () => {
    expect(formatSeasonSpan(["2019", "2020", "2022", "2023", "2025"])).toBe(
      "2019–2020, 2022–2023, 2025",
    );
  });
});
