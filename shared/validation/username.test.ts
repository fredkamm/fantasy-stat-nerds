import { describe, expect, it } from "vitest";
import { validateSleeperUsername } from "./username";

describe("validateSleeperUsername", () => {
  it("accepts a trimmed valid username", () => {
    expect(validateSleeperUsername("  fredkamm ")).toEqual({
      ok: true,
      username: "fredkamm",
    });
  });

  it("rejects empty input", () => {
    expect(validateSleeperUsername("   ").ok).toBe(false);
  });

  it("rejects invalid characters", () => {
    const result = validateSleeperUsername("bad user!");
    expect(result.ok).toBe(false);
  });
});
