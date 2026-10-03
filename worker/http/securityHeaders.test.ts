import { describe, expect, it } from "vitest";
import { applySecurityHeaders } from "./securityHeaders";

describe("security headers", () => {
  it("adds nosniff and deny-framing without replacing Cache-Control", () => {
    const headers = new Headers({ "Cache-Control": "no-store" });
    applySecurityHeaders(headers);
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Content-Security-Policy")).toBeNull();
  });

  it("adds API CSP only when requested", () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { api: true });
    expect(headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });
});
