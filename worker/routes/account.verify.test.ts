// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { MAGIC_LINK_TTL_MS } from "../../shared/api/account";
import { hashToken } from "../auth/tokens";
import { handleVerify } from "./accountAuth";
import { installAuthFixture } from "../testing/authFixture";

const auth = installAuthFixture();

describe("magic link verify", () => {
  it("stores only the token hash and sets a hardened cookie", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_700_000_000_000;
    const response = await auth.sendLink("hash@example.com", now, "198.51.100.1");
    expect(response.status).toBe(202);
    const token = await auth.issuedToken();
    const row = await auth.env.DB.prepare(
      `SELECT token_hash FROM magic_link_tokens WHERE email = ?1`,
    )
      .bind("hash@example.com")
      .first<{ token_hash: string }>();
    expect(row?.token_hash).toBe(await hashToken(token));
    expect(row?.token_hash).not.toBe(token);

    const verified = await handleVerify(
      auth.post("/api/auth/verify", { token }, "198.51.100.1"),
      auth.env,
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
    const session = await auth.env.DB.prepare(
      `SELECT id_hash FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?1)`,
    )
      .bind("hash@example.com")
      .first<{ id_hash: string }>();
    expect(session?.id_hash).toBe(await hashToken(cookieToken));
    expect(JSON.stringify(session)).not.toContain(cookieToken);
  });

  it("accepts a token one millisecond before expiry and rejects one at the exact instant", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_800_000_000_000;
    await auth.sendLink("edge-early@example.com", now, "198.51.100.2");
    const early = await auth.issuedToken();
    await auth.sendLink("edge-exact@example.com", now, "198.51.100.102");
    const exact = await auth.issuedToken();
    const before = await handleVerify(
      auth.post("/api/auth/verify", { token: early }, "198.51.100.2"),
      auth.env,
      now + MAGIC_LINK_TTL_MS - 1,
    );
    const onTime = await handleVerify(
      auth.post("/api/auth/verify", { token: exact }, "198.51.100.102"),
      auth.env,
      now + MAGIC_LINK_TTL_MS,
    );
    expect(before.status).toBe(200);
    expect(onTime.status).toBe(410);
  });

  it("uses one 410 body for unknown, expired, and reused tokens", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 1_900_000_000_000;
    await auth.sendLink("used@example.com", now, "198.51.100.3");
    const token = await auth.issuedToken();
    const first = await handleVerify(
      auth.post("/api/auth/verify", { token }, "198.51.100.3"),
      auth.env,
      now,
    );
    const reused = await handleVerify(
      auth.post("/api/auth/verify", { token }, "198.51.100.3"),
      auth.env,
      now,
    );
    const unknown = await handleVerify(
      auth.post("/api/auth/verify", { token: "a".repeat(43) }, "198.51.100.3"),
      auth.env,
      now,
    );
    await auth.sendLink("late@example.com", now, "198.51.100.4");
    const lateToken = await auth.issuedToken();
    const expired = await handleVerify(
      auth.post("/api/auth/verify", { token: lateToken }, "198.51.100.4"),
      auth.env,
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
  });

  it("invalidates the previous token when a new link is sent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_500_000_000_000;
    await auth.sendLink("rotate@example.com", now, "198.51.100.60");
    const first = await auth.issuedToken();
    await auth.sendLink("rotate@example.com", now, "198.51.100.60");
    const stale = await handleVerify(
      auth.post("/api/auth/verify", { token: first }, "198.51.100.60"),
      auth.env,
      now,
    );
    expect(stale.status).toBe(410);
  });

  it("lets only one of two concurrent verifies succeed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    const now = 2_600_000_000_000;
    await auth.sendLink("race@example.com", now, "198.51.100.61");
    const token = await auth.issuedToken();
    const [left, right] = await Promise.all([
      handleVerify(
        auth.post("/api/auth/verify", { token }, "198.51.100.61"),
        auth.env,
        now,
      ),
      handleVerify(
        auth.post("/api/auth/verify", { token }, "198.51.100.61"),
        auth.env,
        now,
      ),
    ]);
    expect([left.status, right.status].sort()).toEqual([200, 410]);
  });

  it("uses the same 410 when the verify body does not match", async () => {
    const malformed = await handleVerify(
      auth.post("/api/auth/verify", { token: 1 }, "198.51.100.9"),
      auth.env,
      1,
    );
    const unknown = await handleVerify(
      auth.post("/api/auth/verify", { token: "a".repeat(43) }, "198.51.100.9"),
      auth.env,
      1,
    );
    expect(malformed.status).toBe(410);
    expect(await malformed.text()).toBe(await unknown.text());
  });

  it("rejects a verify request with no origin", async () => {
    const verify = await handleVerify(
      new Request("https://fsn.test/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: "a".repeat(43) }),
      }),
      auth.env,
      1,
    );
    expect(verify.status).toBe(403);
  });
});
