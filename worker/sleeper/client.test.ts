import { describe, expect, it, vi } from "vitest";
import {
  SleeperNotFoundError,
  SleeperRateLimitError,
  SleeperUnavailableError,
  SleeperValidationError,
} from "./errors";
import { SleeperHttpClient } from "./http";
import { parseWithSchema } from "./parse";
import { sleeperUserSchema } from "./schemas/user";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Sleeper schemas", () => {
  it("rejects malformed user payloads", () => {
    expect(() => parseWithSchema(sleeperUserSchema, { username: "x" }, "user")).toThrow(
      SleeperValidationError,
    );
  });
});

describe("SleeperHttpClient", () => {
  it("maps null body to not found (Sleeper user miss)", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(null, 200));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      logger: () => undefined,
    });
    await expect(
      http.getJson("/user/missing", "GET /user/{username}", (raw) => raw),
    ).rejects.toBeInstanceOf(SleeperNotFoundError);
  });

  it("maps 404 to not found and does not retry", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(null, 404));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      maxRetries: 2,
      logger: () => undefined,
    });
    await expect(
      http.getJson("/league/1", "GET /league/{league_id}", (raw) => raw),
    ).rejects.toBeInstanceOf(SleeperNotFoundError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries on 429 then succeeds", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: "slow down" }, 429))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      maxRetries: 2,
      retryBaseMs: 1,
      logger: () => undefined,
    });
    const result = await http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw);
    expect(result.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("throws rate limit after exhausted 429 retries", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 429));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      maxRetries: 1,
      retryBaseMs: 1,
      logger: () => undefined,
    });
    await expect(
      http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw),
    ).rejects.toBeInstanceOf(SleeperRateLimitError);
  });

  it("retries 5xx then throws unavailable", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: "boom" }, 503));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      maxRetries: 1,
      retryBaseMs: 1,
      logger: () => undefined,
    });
    await expect(
      http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw),
    ).rejects.toBeInstanceOf(SleeperUnavailableError);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("times out and retries before failing", async () => {
    const fetchImpl = vi.fn(async (...args: Parameters<typeof fetch>) => {
      const init = args[1];
      await new Promise<void>((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) {
          reject(new Error("missing signal"));
          return;
        }
        signal.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
      return jsonResponse({});
    });

    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 20,
      maxRetries: 1,
      retryBaseMs: 1,
      logger: () => undefined,
    });

    await expect(
      http.getJson("/state/nfl", "GET /state/nfl", (raw) => raw),
    ).rejects.toThrow();
    expect(fetchImpl.mock.calls.length).toBeGreaterThan(1);
  });
});
