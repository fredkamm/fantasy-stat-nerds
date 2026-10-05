// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createToken, hashToken } from "./tokens";

describe("auth tokens", () => {
  it("creates a 43-character token and stores a different hash", async () => {
    const token = createToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const hash = await hashToken(token);
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(token);
  });
});
