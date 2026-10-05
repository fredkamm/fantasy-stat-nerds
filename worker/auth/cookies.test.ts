import { describe, expect, it } from "vitest";
import { SESSION_TTL_MS } from "../../shared/api/account";
import { clearSessionCookie, sessionCookie } from "./cookies";

describe("session cookies", () => {
  it("sets the hardened flags and clears with Max-Age=0", () => {
    const set = sessionCookie("abc");
    expect(set).toContain("fsn_session=abc");
    expect(set).toContain("HttpOnly");
    expect(set).toContain("Secure");
    expect(set).toContain("SameSite=Lax");
    expect(set).toContain("Path=/");
    expect(set).toContain(`Max-Age=${SESSION_TTL_MS / 1000}`);
    expect(set).not.toContain("Domain=");
    expect(clearSessionCookie()).toContain("Max-Age=0");
  });
});
