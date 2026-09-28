// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  MAGIC_LINK_TTL_MS,
  RATE_LIMIT_MESSAGE,
  SESSION_TTL_MS,
} from "../../shared/api/account";
import type { MeResponse } from "../../shared/api/account";
import { composeSignInEmail } from "../auth/email";
import { hashToken } from "../auth/tokens";
import { getSessionUser } from "../auth/sessions";
import { handleLogout, handleMagicLink, handleMe, handleVerify } from "./accountAuth";
import { handleMyLeagues, handleSleeperLink } from "./accountMe";
import { createAuthDb } from "../testing/d1Harness";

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

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createAuthDb();
  env = db.env;
  dispose = db.dispose;
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

function post(
  pathname: string,
  body: unknown,
  ip: string,
  origin = "https://fsn.test",
): Request {
  return new Request(`https://fsn.test${pathname}`, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": ip,
    },
    body: JSON.stringify(body),
  });
}

function withAuth(environment: string | undefined, resendApiKey = "test-key"): Env {
  return new Proxy(env, {
    get(target, prop, receiver) {
      if (prop === "ENVIRONMENT") return environment;
      if (prop === "RESEND_API_KEY") return resendApiKey;
      return Reflect.get(target, prop, receiver);
    },
  });
}

async function sendLink(
  email: string,
  now: number,
  ip: string,
  environment = "production",
) {
  return handleMagicLink(
    post("/api/auth/magic-link", { email }, ip),
    withAuth(environment),
    now,
  );
}

async function issuedToken(): Promise<string> {
  const call = vi.mocked(fetch).mock.calls.at(-1)?.[1] as RequestInit | undefined;
  const payload = JSON.parse(String(call?.body)) as { text: string };
  return (payload.text.split("\n")[1] ?? "").split("#token=")[1] ?? "";
}

describe("magic link auth", () => {
  it("stores only the token hash and sets a hardened cookie", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_700_000_000_000;
    const response = await sendLink("hash@example.com", now, "198.51.100.1");
    expect(response.status).toBe(202);
    const token = await issuedToken();
    const row = await env.DB.prepare(
      `SELECT token_hash FROM magic_link_tokens WHERE email = ?1`,
    )
      .bind("hash@example.com")
      .first<{ token_hash: string }>();
    expect(row?.token_hash).toBe(await hashToken(token));
    expect(row?.token_hash).not.toBe(token);

    const verified = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.1"),
      env,
      now,
    );
    const setCookie = verified.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=2592000");
    expect(setCookie).not.toContain("Domain=");
    const cookieToken = setCookie.split(";")[0]?.slice("fsn_session=".length) ?? "";
    const session = await env.DB.prepare(
      `SELECT id_hash FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?1)`,
    )
      .bind("hash@example.com")
      .first<{ id_hash: string }>();
    expect(session?.id_hash).toBe(await hashToken(cookieToken));
    expect(JSON.stringify(session)).not.toContain(cookieToken);
    vi.unstubAllGlobals();
  });

  it("accepts a token one millisecond before expiry and rejects one at the exact instant", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_800_000_000_000;
    await sendLink("edge-early@example.com", now, "198.51.100.2");
    const early = await issuedToken();
    await sendLink("edge-exact@example.com", now, "198.51.100.102");
    const exact = await issuedToken();
    const before = await handleVerify(
      post("/api/auth/verify", { token: early }, "198.51.100.2"),
      env,
      now + MAGIC_LINK_TTL_MS - 1,
    );
    const onTime = await handleVerify(
      post("/api/auth/verify", { token: exact }, "198.51.100.102"),
      env,
      now + MAGIC_LINK_TTL_MS,
    );
    expect(before.status).toBe(200);
    expect(onTime.status).toBe(410);
    vi.unstubAllGlobals();
  });

  it("uses one 410 body for unknown, expired, and reused tokens", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_900_000_000_000;
    await sendLink("used@example.com", now, "198.51.100.3");
    const token = await issuedToken();
    const first = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.3"),
      env,
      now,
    );
    const reused = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.3"),
      env,
      now,
    );
    const unknown = await handleVerify(
      post("/api/auth/verify", { token: "a".repeat(43) }, "198.51.100.3"),
      env,
      now,
    );
    await sendLink("late@example.com", now, "198.51.100.4");
    const lateToken = await issuedToken();
    const expired = await handleVerify(
      post("/api/auth/verify", { token: lateToken }, "198.51.100.4"),
      env,
      now + MAGIC_LINK_TTL_MS + 1,
    );
    expect(first.status).toBe(200);
    const [reusedBody, unknownBody, expiredBody] = await Promise.all([
      reused.text(),
      unknown.text(),
      expired.text(),
    ]);
    expect(reused.status).toBe(410);
    expect(unknown.status).toBe(410);
    expect(expired.status).toBe(410);
    expect(reusedBody).toBe(unknownBody);
    expect(reusedBody).toBe(expiredBody);
    vi.unstubAllGlobals();
  });

  it("keeps send-link responses identical for new and existing emails", async () => {
    const bodies: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      bodies.push(String(init?.body));
      return new Response("{}", { status: 200 });
    });
    const now = 2_000_000_000_000;
    await env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-a", "a@x.com", now)
      .run();
    const known = await sendLink("a@x.com", now, "198.51.100.5");
    const unknown = await sendLink("b@x.com", now, "198.51.100.5");
    expect(known.status).toBe(unknown.status);
    expect(await known.text()).toBe(await unknown.text());
    const knownMail = JSON.parse(bodies[0] ?? "{}") as { subject: string; text: string };
    const unknownMail = JSON.parse(bodies[1] ?? "{}") as {
      subject: string;
      text: string;
    };
    expect(knownMail.subject).toBe(unknownMail.subject);
    expect(knownMail.text.replace(/https\S+/g, "LINK")).toBe(
      unknownMail.text.replace(/https\S+/g, "LINK"),
    );
    expect(composeSignInEmail("https://example.test").subject).toBe(knownMail.subject);
    vi.unstubAllGlobals();
  });

  it("limits five sends per email and twenty per IP", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_100_000_000_000;
    for (let i = 0; i < 5; i += 1) {
      expect((await sendLink("limit@example.com", now, "198.51.100.10")).status).toBe(
        202,
      );
    }
    const blocked = await sendLink("limit@example.com", now, "198.51.100.10");
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);

    for (let i = 0; i < 20; i += 1) {
      expect((await sendLink(`ip${i}@example.com`, now, "198.51.100.11")).status).toBe(
        202,
      );
    }
    expect((await sendLink("ip-extra@example.com", now, "198.51.100.11")).status).toBe(
      429,
    );
    expect((await sendLink("limit@example.com", now, "198.51.100.10")).status).toBe(429);
    expect(
      (await sendLink("limit@example.com", now + 3_600_001, "198.51.100.12")).status,
    ).toBe(202);
    vi.unstubAllGlobals();
  }, 20_000);

  it("returns the same rate-limit body for known and unknown emails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 3_000_000_000_000;
    await env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-known-rl", "known-rl@example.com", now)
      .run();
    for (let i = 0; i < 5; i += 1) {
      expect((await sendLink("known-rl@example.com", now, "198.51.100.100")).status).toBe(
        202,
      );
      expect(
        (await sendLink("unknown-rl@example.com", now, "198.51.100.101")).status,
      ).toBe(202);
    }
    const known = await sendLink("known-rl@example.com", now, "198.51.100.100");
    const unknown = await sendLink("unknown-rl@example.com", now, "198.51.100.101");
    expect(known.status).toBe(429);
    expect(unknown.status).toBe(429);
    const [knownBody, unknownBody] = await Promise.all([known.text(), unknown.text()]);
    expect(knownBody).toBe(unknownBody);
    expect(JSON.parse(knownBody)).toEqual({
      error: "rate_limit",
      message: RATE_LIMIT_MESSAGE,
    });
    vi.unstubAllGlobals();
  });

  it("prints the link only for the exact development environment", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const now = 2_200_000_000_000;
    const closed = [
      "production",
      undefined,
      "",
      "staging",
      "Development",
      "dev",
      " development ",
    ] as const;
    for (const [index, environment] of closed.entries()) {
      fetchMock.mockClear();
      log.mockClear();
      const response = await sendLink(
        `gate${index}@example.com`,
        now,
        `198.51.100.${110 + index}`,
        environment,
      );
      expect(await response.json()).toEqual({ ok: true });
      expect(log.mock.calls.join(" ")).not.toContain("/sign-in/verify");
      expect(fetchMock).toHaveBeenCalled();
      const init = fetchMock.mock.calls.at(-1)?.[1];
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-key");
    }

    fetchMock.mockClear();
    log.mockClear();
    const dev = await sendLink(
      "dev-only@example.com",
      now,
      "198.51.100.120",
      "development",
    );
    const body = (await dev.json()) as { devLink?: string };
    expect(body.devLink).toContain("/sign-in/verify#token=");
    expect(log).toHaveBeenCalledWith(body.devLink);
    expect(fetchMock).not.toHaveBeenCalled();
    log.mockRestore();
    vi.unstubAllGlobals();
  });

  it("rejects a foreign origin and an oversized body", async () => {
    const foreign = await handleMagicLink(
      post(
        "/api/auth/magic-link",
        { email: "x@y.co" },
        "198.51.100.30",
        "https://evil.test",
      ),
      env,
      1,
    );
    expect(foreign.status).toBe(403);
    const huge = new Request("https://fsn.test/api/auth/magic-link", {
      method: "POST",
      headers: { Origin: "https://fsn.test", "CF-Connecting-IP": "198.51.100.31" },
      body: "x".repeat(4097),
    });
    expect((await handleMagicLink(huge, env, 1)).status).toBe(400);
  });

  it("requires a session and a sleeper link for my leagues", async () => {
    expect(
      (await handleMyLeagues(new Request("https://fsn.test/api/me/leagues"), env, 1))
        .status,
    ).toBe(401);
    expect((await handleMe(new Request("https://fsn.test/api/me"), env, 1)).status).toBe(
      401,
    );
    expect(
      await getSessionUser(env.DB, new Request("https://fsn.test/api/me"), 1),
    ).toBeNull();
  });

  it("returns the same 503 when Resend throws, for any email", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    const now = 3_100_000_000_000;
    await env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-resend", "known-resend@example.com", now)
      .run();
    const known = await sendLink("known-resend@example.com", now, "198.51.100.130");
    const unknown = await sendLink("unknown-resend@example.com", now, "198.51.100.131");
    expect(known.status).toBe(503);
    expect(unknown.status).toBe(503);
    const [knownBody, unknownBody] = await Promise.all([known.text(), unknown.text()]);
    expect(knownBody).toBe(unknownBody);
    expect(JSON.parse(knownBody)).toEqual({
      error: "email_unavailable",
      message: "We couldn't send the email. Try again later.",
    });
    vi.unstubAllGlobals();
  });

  it("returns 503 when production has no email key", async () => {
    const response = await handleMagicLink(
      post("/api/auth/magic-link", { email: "nokey@example.com" }, "198.51.100.40"),
      withAuth("production", ""),
      2_300_000_000_000,
    );
    expect(response.status).toBe(503);
  });

  it("links a Sleeper user and lists leagues for that session", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_400_000_000_000;
    await sendLink("link@example.com", now, "198.51.100.50");
    const token = await issuedToken();
    const verified = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.50"),
      env,
      now,
    );
    const cookie = verified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    expect(
      (
        await handleMyLeagues(
          new Request("https://fsn.test/api/me/leagues", { headers: { Cookie: cookie } }),
          env,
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
      env,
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
      env,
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
      env,
      now,
    );
    expect(((await replaced.json()) as MeResponse).sleeper?.username).toBe("other");
    const rows = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM sleeper_links WHERE user_id = ?1`,
    )
      .bind(me.user.id)
      .first<{ n: number }>();
    expect(rows?.n).toBe(1);
    const leagues = await handleMyLeagues(
      new Request("https://fsn.test/api/me/leagues", { headers: { Cookie: cookie } }),
      env,
      now,
    );
    expect(leagues.status).toBe(200);
    vi.unstubAllGlobals();
  });

  it("invalidates the previous token when a new link is sent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_500_000_000_000;
    await sendLink("rotate@example.com", now, "198.51.100.60");
    const first = await issuedToken();
    await sendLink("rotate@example.com", now, "198.51.100.60");
    const stale = await handleVerify(
      post("/api/auth/verify", { token: first }, "198.51.100.60"),
      env,
      now,
    );
    expect(stale.status).toBe(410);
    vi.unstubAllGlobals();
  });

  it("lets only one of two concurrent verifies succeed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_600_000_000_000;
    await sendLink("race@example.com", now, "198.51.100.61");
    const token = await issuedToken();
    const [left, right] = await Promise.all([
      handleVerify(post("/api/auth/verify", { token }, "198.51.100.61"), env, now),
      handleVerify(post("/api/auth/verify", { token }, "198.51.100.61"), env, now),
    ]);
    expect([left.status, right.status].sort()).toEqual([200, 410]);
    vi.unstubAllGlobals();
  });

  it("expires the session, slides it after a day, and clears it on logout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_700_000_000_000;
    await sendLink("session@example.com", now, "198.51.100.70");
    const token = await issuedToken();
    const verified = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.70"),
      env,
      now,
    );
    const cookie = verified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const authed = () =>
      new Request("https://fsn.test/api/me", { headers: { Cookie: cookie } });

    const quiet = await handleMe(authed(), env, now + 60 * 60 * 1000);
    expect(quiet.headers.get("Set-Cookie")).toBeNull();

    const renewed = await handleMe(authed(), env, now + 24 * 60 * 60 * 1000 + 1);
    expect(renewed.headers.get("Set-Cookie")).toContain("Max-Age=2592000");

    await sendLink("expire@example.com", now, "198.51.100.72");
    const expireToken = await issuedToken();
    const expireVerified = await handleVerify(
      post("/api/auth/verify", { token: expireToken }, "198.51.100.72"),
      env,
      now,
    );
    const expireCookie = expireVerified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const expired = await handleMe(
      new Request("https://fsn.test/api/me", { headers: { Cookie: expireCookie } }),
      env,
      now + SESSION_TTL_MS + 1,
    );
    expect(expired.status).toBe(401);
    expect(expired.headers.get("Set-Cookie")).toContain("Max-Age=0");

    await sendLink("logout@example.com", now, "198.51.100.71");
    const logoutToken = await issuedToken();
    const loggedIn = await handleVerify(
      post("/api/auth/verify", { token: logoutToken }, "198.51.100.71"),
      env,
      now,
    );
    const logoutCookie = loggedIn.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const loggedOut = await handleLogout(
      new Request("https://fsn.test/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://fsn.test", Cookie: logoutCookie },
      }),
      env,
    );
    expect(loggedOut.status).toBe(204);
    expect(loggedOut.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const row = await env.DB.prepare(`SELECT id_hash FROM sessions WHERE id_hash = ?1`)
      .bind(await hashToken(logoutCookie.slice("fsn_session=".length)))
      .first();
    expect(row).toBeNull();
    vi.unstubAllGlobals();
  });

  it("blocks missing origins and ignores invalid emails for the rate limit", async () => {
    const verify = await handleVerify(
      new Request("https://fsn.test/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: "a".repeat(43) }),
      }),
      env,
      1,
    );
    expect(verify.status).toBe(403);
    const me = await handleMe(new Request("https://fsn.test/api/me"), env, 1);
    expect(me.status).toBe(401);

    const before = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM auth_rate_limits`,
    ).first<{
      n: number;
    }>();
    const bad = await handleMagicLink(
      post("/api/auth/magic-link", { email: "not-an-email" }, "198.51.100.80"),
      withAuth("production"),
      2_800_000_000_000,
    );
    expect(bad.status).toBe(400);
    const after = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM auth_rate_limits`,
    ).first<{
      n: number;
    }>();
    expect(after?.n).toBe(before?.n);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    await sendLink("badname@example.com", 2_800_000_000_000, "198.51.100.81");
    const token = await issuedToken();
    const verified = await handleVerify(
      post("/api/auth/verify", { token }, "198.51.100.81"),
      env,
      2_800_000_000_000,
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
      env,
      2_800_000_000_000,
    );
    expect(badName.status).toBe(400);
    vi.unstubAllGlobals();
  });
});

describe("wrangler config", () => {
  it("does not commit the Resend key", () => {
    const config = readFileSync(path.resolve("wrangler.jsonc"), "utf8");
    expect(config).not.toContain("RESEND_API_KEY");
  });
});
