// @vitest-environment node
import { describe, expect, it } from "vitest";
import { RATE_LIMIT_MESSAGE } from "../../shared/api/account";
import { composeSignInEmail } from "../auth/email";
import { handleMagicLink } from "./accountAuth";
import { installAuthFixture } from "../testing/authFixture";

const auth = installAuthFixture();

describe("magic link send", () => {
  it("keeps send-link responses identical for new and existing emails", async () => {
    const now = 2_000_000_000_000;
    await auth.env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-a", "a@x.com", now)
      .run();
    const known = await auth.sendLink("a@x.com", now, "198.51.100.5");
    const unknown = await auth.sendLink("b@x.com", now, "198.51.100.5");
    expect(known.status).toBe(unknown.status);
    expect(await known.text()).toBe(await unknown.text());
    const [knownMail, unknownMail] = auth.sentMail();
    expect(knownMail.subject.replace(/\d{6}/g, "CODE")).toBe(
      unknownMail.subject.replace(/\d{6}/g, "CODE"),
    );
    expect(
      knownMail.text.replace(/https\S+/g, "LINK").replace(/\b\d{6}\b/g, "CODE"),
    ).toBe(unknownMail.text.replace(/https\S+/g, "LINK").replace(/\b\d{6}\b/g, "CODE"));
    expect(
      composeSignInEmail("https://example.test", "000000").subject.replace(
        /\d{6}/g,
        "CODE",
      ),
    ).toBe(knownMail.subject.replace(/\d{6}/g, "CODE"));
  });

  it("limits three sends per email and five per IP", async () => {
    const now = 2_100_000_000_000;
    for (let i = 0; i < 3; i += 1) {
      expect(
        (await auth.sendLink("limit@example.com", now, "198.51.100.10")).status,
      ).toBe(202);
    }
    const blocked = await auth.sendLink("limit@example.com", now, "198.51.100.10");
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);

    for (let i = 0; i < 5; i += 1) {
      expect(
        (await auth.sendLink(`ip${i}@example.com`, now, "198.51.100.11")).status,
      ).toBe(202);
    }
    expect(
      (await auth.sendLink("ip-extra@example.com", now, "198.51.100.11")).status,
    ).toBe(429);
    expect((await auth.sendLink("limit@example.com", now, "198.51.100.10")).status).toBe(
      429,
    );
    expect(
      (await auth.sendLink("limit@example.com", now + 3_600_001, "198.51.100.12")).status,
    ).toBe(202);
  }, 20_000);

  it("returns the same rate-limit body for known and unknown emails", async () => {
    const now = 3_000_000_000_000;
    await auth.env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-known-rl", "known-rl@example.com", now)
      .run();
    for (let i = 0; i < 3; i += 1) {
      expect(
        (await auth.sendLink("known-rl@example.com", now, "198.51.100.100")).status,
      ).toBe(202);
      expect(
        (await auth.sendLink("unknown-rl@example.com", now, "198.51.100.101")).status,
      ).toBe(202);
    }
    const known = await auth.sendLink("known-rl@example.com", now, "198.51.100.100");
    const unknown = await auth.sendLink("unknown-rl@example.com", now, "198.51.100.101");
    expect(known.status).toBe(429);
    expect(unknown.status).toBe(429);
    const [knownBody, unknownBody] = await Promise.all([known.text(), unknown.text()]);
    expect(knownBody).toBe(unknownBody);
    expect(JSON.parse(knownBody)).toEqual({
      error: "rate_limit",
      message: RATE_LIMIT_MESSAGE,
    });
  });

  it("rejects a foreign origin and an oversized body", async () => {
    const foreign = await handleMagicLink(
      auth.post(
        "/api/auth/magic-link",
        { email: "x@y.co" },
        "198.51.100.30",
        "https://evil.test",
      ),
      auth.env,
      1,
    );
    expect(foreign.status).toBe(403);
    const huge = new Request("https://fsn.test/api/auth/magic-link", {
      method: "POST",
      headers: { Origin: "https://fsn.test", "CF-Connecting-IP": "198.51.100.31" },
      body: "x".repeat(4097),
    });
    expect((await handleMagicLink(huge, auth.env, 1)).status).toBe(400);
  });

  it("does not count an invalid email toward the rate limit", async () => {
    const before = await auth.env.DB.prepare(
      `SELECT COUNT(*) AS n FROM auth_rate_limits`,
    ).first<{ n: number }>();
    const bad = await handleMagicLink(
      auth.post(
        "/api/auth/magic-link",
        { email: "not-an-email", turnstileToken: "test-token" },
        "198.51.100.80",
      ),
      auth.withAuth("production"),
      2_800_000_000_000,
    );
    expect(bad.status).toBe(400);
    const after = await auth.env.DB.prepare(
      `SELECT COUNT(*) AS n FROM auth_rate_limits`,
    ).first<{ n: number }>();
    expect(after?.n).toBe(before?.n);
  });

  it("returns the same 503 when sending throws, for any email", async () => {
    const now = 3_100_000_000_000;
    await auth.env.DB.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)`,
    )
      .bind("user-resend", "known-resend@example.com", now)
      .run();
    const failSend = async () => {
      throw new Error("network");
    };
    const known = await auth.sendLink(
      "known-resend@example.com",
      now,
      "198.51.100.130",
      "production",
      { send: failSend },
    );
    const unknown = await auth.sendLink(
      "unknown-resend@example.com",
      now,
      "198.51.100.131",
      "production",
      { send: failSend },
    );
    expect(known.status).toBe(503);
    expect(unknown.status).toBe(503);
    const [knownBody, unknownBody] = await Promise.all([known.text(), unknown.text()]);
    expect(knownBody).toBe(unknownBody);
    expect(JSON.parse(knownBody)).toEqual({
      error: "email_unavailable",
      message: "We couldn't send the email. Try again later.",
    });
  });

  it("returns 503 when production has no email binding", async () => {
    const response = await handleMagicLink(
      auth.post(
        "/api/auth/magic-link",
        { email: "nokey@example.com", turnstileToken: "test-token" },
        "198.51.100.40",
      ),
      auth.withAuth("production", { omitEmail: true }),
      2_300_000_000_000,
    );
    expect(response.status).toBe(503);
  });
});
