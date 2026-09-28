// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createToken, hashToken, isTokenShape } from "./tokens";

describe("auth tokens", () => {
  it("creates a 43-character token and stores a different hash", async () => {
    const token = createToken();
    expect(isTokenShape(token)).toBe(true);
    expect(token).toHaveLength(43);
    const hash = await hashToken(token);
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(token);
    expect(isTokenShape("short")).toBe(false);
  });
});
