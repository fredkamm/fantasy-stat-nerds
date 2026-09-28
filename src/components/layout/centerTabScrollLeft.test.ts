import { describe, expect, it } from "vitest";
import { centerTabScrollLeft } from "./centerTabScrollLeft";

const row = { clientWidth: 300, scrollWidth: 800 };

describe("centerTabScrollLeft", () => {
  it("keeps the first tab left-aligned", () => {
    expect(centerTabScrollLeft(row, { offsetLeft: 16, offsetWidth: 70 })).toBe(0);
  });

  it("centers a middle tab", () => {
    expect(centerTabScrollLeft(row, { offsetLeft: 300, offsetWidth: 80 })).toBe(190);
  });

  it("keeps the last tab right-aligned", () => {
    expect(centerTabScrollLeft(row, { offsetLeft: 700, offsetWidth: 80 })).toBe(500);
  });

  it("does not scroll a row that already fits", () => {
    expect(
      centerTabScrollLeft(
        { clientWidth: 400, scrollWidth: 400 },
        { offsetLeft: 180, offsetWidth: 80 },
      ),
    ).toBe(0);
  });
});
