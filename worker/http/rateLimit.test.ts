import { describe, expect, it, vi } from "vitest";
import {
  clientIp,
  enforceApiRateLimits,
  heavyScopeKey,
  isHeavyApiPath,
  type RateLimitEnv,
} from "./rateLimit";

function request(path: string, headers?: Record<string, string>): Request {
  return new Request(`https://example.com${path}`, { headers });
}

describe("API rate limit helpers", () => {
  it("prefers CF-Connecting-IP", () => {
    expect(
      clientIp(
        request("/api/leagues/1/overview", {
          "CF-Connecting-IP": "203.0.113.9",
          "X-Forwarded-For": "1.1.1.1",
        }),
      ),
    ).toBe("203.0.113.9");
  });

  it("classifies heavy league assemblies", () => {
    expect(isHeavyApiPath("/api/leagues/100/overview")).toBe(true);
    expect(isHeavyApiPath("/api/leagues/100/h2h")).toBe(true);
    expect(isHeavyApiPath("/api/leagues/100/seasons")).toBe(true);
    expect(isHeavyApiPath("/api/users/abc/portfolio")).toBe(true);
    expect(isHeavyApiPath("/api/leagues/100")).toBe(false);
    expect(isHeavyApiPath("/api/health")).toBe(false);
    expect(heavyScopeKey("/api/leagues/100/overview")).toBe("league:100");
  });

  it("skips health and non-API paths", async () => {
    const env = {} as RateLimitEnv;
    expect(
      await enforceApiRateLimits(
        request("/api/health"),
        env,
        new URL("https://x/api/health"),
      ),
    ).toBeNull();
    expect(
      await enforceApiRateLimits(
        request("/leagues/1"),
        env,
        new URL("https://x/leagues/1"),
      ),
    ).toBeNull();
  });

  it("returns 429 when the API limiter rejects", async () => {
    const env = {
      API_RATE_LIMIT: {
        limit: vi.fn().mockResolvedValue({ success: false }),
      },
    } as RateLimitEnv;

    const response = await enforceApiRateLimits(
      request("/api/discovery/by-username/bob", { "CF-Connecting-IP": "203.0.113.9" }),
      env,
      new URL("https://x/api/discovery/by-username/bob"),
    );

    expect(response?.status).toBe(429);
    expect(await response?.json()).toMatchObject({ error: "rate_limit" });
  });

  it("applies the heavy limiter after the API limiter allows", async () => {
    const env = {
      API_RATE_LIMIT: {
        limit: vi.fn().mockResolvedValue({ success: true }),
      },
      HEAVY_RATE_LIMIT: {
        limit: vi.fn().mockResolvedValue({ success: false }),
      },
    } as RateLimitEnv;

    const response = await enforceApiRateLimits(
      request("/api/leagues/100/overview", { "CF-Connecting-IP": "203.0.113.9" }),
      env,
      new URL("https://x/api/leagues/100/overview"),
    );

    expect(response?.status).toBe(429);
    expect(env.HEAVY_RATE_LIMIT?.limit).toHaveBeenCalledWith({
      key: "ip:203.0.113.9:league:100",
    });
  });

  it("fails open when limit() throws", async () => {
    const env = {
      API_RATE_LIMIT: {
        limit: vi.fn().mockRejectedValue(new Error("binding down")),
      },
    } as RateLimitEnv;

    const response = await enforceApiRateLimits(
      request("/api/leagues/100"),
      env,
      new URL("https://x/api/leagues/100"),
    );
    expect(response).toBeNull();
  });
});
