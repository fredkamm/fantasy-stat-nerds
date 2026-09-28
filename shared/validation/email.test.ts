import { describe, expect, it } from "vitest";
import { validateEmail } from "./email";

describe("validateEmail", () => {
  it("accepts a trimmed lowercase address", () => {
    expect(validateEmail("  Ada@Example.com ")).toEqual({
      ok: true,
      email: "ada@example.com",
    });
  });

  it("rejects an address without a dotted domain", () => {
    expect(validateEmail("ada@localhost").ok).toBe(false);
    expect(validateEmail("not-an-email").ok).toBe(false);
  });
});
