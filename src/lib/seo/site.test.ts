import { describe, expect, it } from "vitest";
import { DEFAULT_TITLE, formatPageTitle } from "./site";

describe("formatPageTitle", () => {
  it("returns the default title when page title is empty", () => {
    expect(formatPageTitle()).toBe(DEFAULT_TITLE);
    expect(formatPageTitle("   ")).toBe(DEFAULT_TITLE);
  });

  it("appends the site name for page-specific titles", () => {
    expect(formatPageTitle("The Big League — Sleeper Stats")).toBe(
      "The Big League — Sleeper Stats | Fantasy Stat Nerds",
    );
  });
});
