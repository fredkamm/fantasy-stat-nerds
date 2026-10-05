// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { SESSION_TTL_MS } from "../../shared/api/account";
import { hashToken } from "../auth/tokens";
import { getSessionUser } from "../auth/sessions";
import { handleLogout, handleVerifyCode } from "./accountAuth";
import { handleMe } from "./accountMe";
import { installAuthFixture, fetchAllowingTurnstile } from "../testing/authFixture";

const auth = installAuthFixture();

describe("sessions", () => {
  it("requires a session", async () => {
    expect(
      (await handleMe(new Request("https://fsn.test/api/me"), auth.env, 1)).status,
    ).toBe(401);
    expect(
      await getSessionUser(auth.env.DB, new Request("https://fsn.test/api/me"), 1),
    ).toBeNull();
  });

  it("expires the session, slides it after a day, and clears it on logout", async () => {
    vi.stubGlobal("fetch", vi.fn(fetchAllowingTurnstile()));
    const now = 2_700_000_000_000;
    await auth.sendLink("session@example.com", now, "198.51.100.70");
    const code = await auth.issuedCode();
    const verified = await handleVerifyCode(
      auth.post(
        "/api/auth/verify-code",
        { email: "session@example.com", code },
        "198.51.100.70",
      ),
      auth.env,
      now,
    );
    const cookie = verified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const authed = () =>
      new Request("https://fsn.test/api/me", { headers: { Cookie: cookie } });

    const sessionId = await hashToken(cookie.slice("fsn_session=".length));
    const quiet = await handleMe(authed(), auth.env, now + 60 * 60 * 1000);
    expect(quiet.headers.get("Set-Cookie")).toBeNull();
    const quietRow = await auth.env.DB.prepare(
      `SELECT last_seen_at FROM sessions WHERE id_hash = ?1`,
    )
      .bind(sessionId)
      .first<{ last_seen_at: number }>();
    expect(quietRow?.last_seen_at).toBe(now);

    const renewedAt = now + 24 * 60 * 60 * 1000 + 1;
    const renewed = await handleMe(authed(), auth.env, renewedAt);
    expect(renewed.headers.get("Set-Cookie")).toContain(
      `Max-Age=${SESSION_TTL_MS / 1000}`,
    );
    const renewedRow = await auth.env.DB.prepare(
      `SELECT expires_at FROM sessions WHERE id_hash = ?1`,
    )
      .bind(sessionId)
      .first<{ expires_at: number }>();
    expect(renewedRow?.expires_at).toBe(renewedAt + SESSION_TTL_MS);

    await auth.sendLink("expire@example.com", now, "198.51.100.72");
    const expireCode = await auth.issuedCode();
    const expireVerified = await handleVerifyCode(
      auth.post(
        "/api/auth/verify-code",
        { email: "expire@example.com", code: expireCode },
        "198.51.100.72",
      ),
      auth.env,
      now,
    );
    const expireCookie = expireVerified.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const expired = await handleMe(
      new Request("https://fsn.test/api/me", { headers: { Cookie: expireCookie } }),
      auth.env,
      now + SESSION_TTL_MS + 1,
    );
    expect(expired.status).toBe(401);
    expect(expired.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const expiredRow = await auth.env.DB.prepare(
      `SELECT id_hash FROM sessions WHERE id_hash = ?1`,
    )
      .bind(await hashToken(expireCookie.slice("fsn_session=".length)))
      .first();
    expect(expiredRow).toBeNull();

    await auth.sendLink("logout@example.com", now, "198.51.100.71");
    const logoutCode = await auth.issuedCode();
    const loggedIn = await handleVerifyCode(
      auth.post(
        "/api/auth/verify-code",
        { email: "logout@example.com", code: logoutCode },
        "198.51.100.71",
      ),
      auth.env,
      now,
    );
    const logoutCookie = loggedIn.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const loggedOut = await handleLogout(
      new Request("https://fsn.test/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://fsn.test", Cookie: logoutCookie },
      }),
      auth.env,
    );
    expect(loggedOut.status).toBe(204);
    expect(loggedOut.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const row = await auth.env.DB.prepare(
      `SELECT id_hash FROM sessions WHERE id_hash = ?1`,
    )
      .bind(await hashToken(logoutCookie.slice("fsn_session=".length)))
      .first();
    expect(row).toBeNull();
  });

  it("rejects logout when the origin is missing or foreign", async () => {
    const missing = await handleLogout(
      new Request("https://fsn.test/api/auth/logout", { method: "POST" }),
      auth.env,
    );
    const foreign = await handleLogout(
      new Request("https://fsn.test/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://evil.test" },
      }),
      auth.env,
    );
    expect(missing.status).toBe(403);
    expect(foreign.status).toBe(403);
  });
});
