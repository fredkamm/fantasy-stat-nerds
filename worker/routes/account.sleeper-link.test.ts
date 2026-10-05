// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { MeResponse } from "../../shared/api/account";
import { handleVerifyCode } from "./accountAuth";
import { handleMyLeagues, handleSleeperLink } from "./accountMe";
import { installAuthFixture, fetchAllowingTurnstile } from "../testing/authFixture";

vi.mock("../sleeper/client", async () => {
  const { SleeperNotFoundError } = await import("../sleeper/errors");
  return {
    SleeperClient: class {
      async getUser(username: string) {
        if (username === "nobody") {
          throw new SleeperNotFoundError({ endpoint: "/user/nobody" });
        }
        if (username === "other") {
          return { user_id: "111", username: "other", avatar: null };
        }
        return { user_id: "424242", username: "Canonical", avatar: "avatarhash" };
      }
    },
  };
});

vi.mock("../discovery/service", () => ({
  discoverByUserId: vi.fn(async () => ({
    user: { userId: "424242", username: "Canonical", displayName: "Canonical" },
    leagues: [],
    notes: [],
    nflSeason: null,
    previousNflSeason: null,
  })),
}));

const auth = installAuthFixture();

describe("sleeper link", () => {
  it("requires a session before listing leagues", async () => {
    expect(
      (await handleMyLeagues(new Request("https://fsn.test/api/me/leagues"), auth.env, 1))
        .status,
    ).toBe(401);
  });

  it("links a Sleeper user and lists leagues for that session", async () => {
    vi.stubGlobal("fetch", vi.fn(fetchAllowingTurnstile()));
    const now = 2_400_000_000_000;
    await auth.sendLink("link@example.com", now, "198.51.100.50");
    const code = await auth.issuedCode();
    const verified = await handleVerifyCode(
      auth.post(
        "/api/auth/verify-code",
        { email: "link@example.com", code },
        "198.51.100.50",
      ),
      auth.env,
      now,
    );
    const cookie = verified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    expect(
      (
        await handleMyLeagues(
          new Request("https://fsn.test/api/me/leagues", { headers: { Cookie: cookie } }),
          auth.env,
          now,
        )
      ).status,
    ).toBe(403);
    const missing = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: {
          Origin: "https://fsn.test",
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "nobody" }),
      }),
      auth.env,
      now,
    );
    expect(missing.status).toBe(404);
    const linked = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: {
          Origin: "https://fsn.test",
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "canonical" }),
      }),
      auth.env,
      now,
    );
    expect(linked.status).toBe(200);
    const me = (await linked.json()) as MeResponse;
    expect(me.sleeper?.username).toBe("Canonical");
    expect(me.user.plan).toBe("free");
    const replaced = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: {
          Origin: "https://fsn.test",
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "other" }),
      }),
      auth.env,
      now,
    );
    expect(((await replaced.json()) as MeResponse).sleeper?.username).toBe("other");
    const rows = await auth.env.DB.prepare(
      `SELECT COUNT(*) AS n FROM sleeper_links WHERE user_id = ?1`,
    )
      .bind(me.user.id)
      .first<{ n: number }>();
    expect(rows?.n).toBe(1);
    const leagues = await handleMyLeagues(
      new Request("https://fsn.test/api/me/leagues", { headers: { Cookie: cookie } }),
      auth.env,
      now,
    );
    expect(leagues.status).toBe(200);
  });

  it("rejects a username that is not a Sleeper handle", async () => {
    vi.stubGlobal("fetch", vi.fn(fetchAllowingTurnstile()));
    const now = 2_800_000_000_000;
    await auth.sendLink("badname@example.com", now, "198.51.100.81");
    const code = await auth.issuedCode();
    const verified = await handleVerifyCode(
      auth.post(
        "/api/auth/verify-code",
        { email: "badname@example.com", code },
        "198.51.100.81",
      ),
      auth.env,
      now,
    );
    const cookie = verified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const badName = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: {
          Origin: "https://fsn.test",
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "bad name" }),
      }),
      auth.env,
      now,
    );
    expect(badName.status).toBe(400);
  });

  it("rejects a link when the origin is missing or foreign", async () => {
    const body = JSON.stringify({ username: "canonical" });
    const missing = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      }),
      auth.env,
      1,
    );
    const foreign = await handleSleeperLink(
      new Request("https://fsn.test/api/me/sleeper-link", {
        method: "PUT",
        headers: { Origin: "https://evil.test", "Content-Type": "application/json" },
        body,
      }),
      auth.env,
      1,
    );
    expect(missing.status).toBe(403);
    expect(foreign.status).toBe(403);
  });
});
