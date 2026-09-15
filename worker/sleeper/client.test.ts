import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { SleeperClient } from "./client";
import {
  SleeperNotFoundError,
  SleeperRateLimitError,
  SleeperUnavailableError,
  SleeperValidationError,
} from "./errors";
import { SleeperHttpClient } from "./http";
import { parseArrayWithSchema, parseWithSchema } from "./parse";
import {
  sleeperDraftPickSchema,
  sleeperDraftSchema,
  sleeperTradedPickSchema,
} from "./schemas/draft";
import { sleeperLeagueSchema, sleeperRosterSchema } from "./schemas/league";
import { sleeperMatchupSchema } from "./schemas/matchup";
import { sleeperPlayersMapSchema } from "./schemas/player";
import { sleeperUserSchema } from "./schemas/user";

const fixtureDir = join(dirname(fileURLToPath(import.meta.url)), "__fixtures__");

function loadFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(fixtureDir, `${name}.json`), "utf8")) as unknown;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Sleeper schemas against fixtures", () => {
  it("parses a normal user fixture", () => {
    const user = parseWithSchema(sleeperUserSchema, loadFixture("user"), "user");
    expect(user.user_id).toBeTruthy();
    expect(user.username).toBe("fredkamm");
  });

  it("tolerates unknown fields", () => {
    const base = loadFixture("user");
    expect(base && typeof base === "object").toBe(true);
    const user = parseWithSchema(
      sleeperUserSchema,
      { ...(base as object), extra_future_field: true },
      "user",
    );
    expect(user.username).toBe("fredkamm");
  });

  it("allows missing optional fields", () => {
    const user = parseWithSchema(
      sleeperUserSchema,
      { user_id: "1", username: "x" },
      "user",
    );
    expect(user.display_name).toBeUndefined();
  });

  it("rejects malformed user payloads", () => {
    expect(() => parseWithSchema(sleeperUserSchema, { username: "x" }, "user")).toThrow(
      SleeperValidationError,
    );
  });

  it("parses league, rosters, matchups, draft, and players fixtures", () => {
    expect(
      parseWithSchema(sleeperLeagueSchema, loadFixture("league"), "league").league_id,
    ).toBeTruthy();
    expect(
      parseArrayWithSchema(sleeperRosterSchema, loadFixture("rosters"), "rosters").length,
    ).toBeGreaterThan(0);
    expect(
      parseArrayWithSchema(sleeperMatchupSchema, loadFixture("matchups"), "matchups")
        .length,
    ).toBeGreaterThan(0);
    expect(
      parseWithSchema(sleeperDraftSchema, loadFixture("draft"), "draft").draft_id,
    ).toBeTruthy();
    expect(
      parseArrayWithSchema(sleeperDraftSchema, loadFixture("drafts"), "drafts").length,
    ).toBeGreaterThan(0);
    expect(
      parseArrayWithSchema(sleeperDraftPickSchema, loadFixture("draft_picks"), "picks")
        .length,
    ).toBeGreaterThan(0);
    expect(
      parseArrayWithSchema(
        sleeperTradedPickSchema,
        loadFixture("draft_traded_picks"),
        "traded",
      )[0]?.draft_id,
    ).toBe("1312088528313680000");
    expect(
      parseArrayWithSchema(
        sleeperTradedPickSchema,
        loadFixture("league_traded_picks"),
        "league_traded",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      Object.keys(
        parseWithSchema(sleeperPlayersMapSchema, loadFixture("players"), "players"),
      ).length,
    ).toBeGreaterThan(0);
  });

  it("accepts numeric draft_id on traded picks", () => {
    const parsed = parseArrayWithSchema(
      sleeperTradedPickSchema,
      [
        {
          round: 2,
          season: "2019",
          draft_id: 439263961217495040,
          roster_id: 1,
          owner_id: 10,
          previous_owner_id: 2,
        },
      ],
      "traded",
    );
    expect(parsed[0]?.draft_id).toBe("439263961217495040");
  });
});

describe("SleeperHttpClient", () => {
  it("returns parsed JSON on success", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(loadFixture("user")));
    const http = new SleeperHttpClient({
      fetchImpl: fetchImpl as typeof fetch,
      logger: () => undefined,
    });
    const result = await http.getJson("/user/fredkamm", "GET /user/{username}", (raw) =>
      parseWithSchema(sleeperUserSchema, raw, "GET /user/{username}"),
    );
    expect(result.data.username).toBe("fredkamm");
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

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
      .mockResolvedValueOnce(jsonResponse(loadFixture("state")));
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

describe("SleeperClient wrappers", () => {
  it("getUser uses the user endpoint wrapper", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(loadFixture("user")));
    const client = new SleeperClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      logger: () => undefined,
    });
    const user = await client.getUser("fredkamm");
    expect(user.user_id).toBeTruthy();
    const firstUrl = String(fetchImpl.mock.calls.at(0)?.at(0) ?? "");
    expect(firstUrl).toContain("/user/fredkamm");
  });

  it("getUserLeagues hits the nfl season path", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(loadFixture("leagues")));
    const client = new SleeperClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      logger: () => undefined,
    });
    const leagues = await client.getUserLeagues("439262217636933632", "2026");
    expect(leagues[0]?.league_id).toBeTruthy();
    const firstUrl = String(fetchImpl.mock.calls.at(0)?.at(0) ?? "");
    expect(firstUrl).toContain("/user/439262217636933632/leagues/nfl/2026");
  });
});
