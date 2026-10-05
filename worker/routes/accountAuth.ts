import { MAGIC_LINK_TTL_MS, RATE_LIMIT_MESSAGE } from "../../shared/api/account";
import { validateEmail } from "../../shared/validation/email";
import { readAuthEnv } from "../env";
import { deliverSignInEmail } from "../auth/email";
import {
  cleanupAuthRows,
  consumeSendAllowance,
  consumeVerifyCodeAllowance,
  DAILY_EMAIL_CAP,
  incrementDailySendCount,
  readDailySendCount,
  utcDay,
} from "../auth/rateLimit";
import { verifyTurnstile } from "../auth/turnstile";
import { clearSessionCookie } from "../auth/cookies";
import { createSession, deleteSession } from "../auth/sessions";
import { createSignInCode, createToken, hashToken, isTokenShape } from "../auth/tokens";
import { clientIp } from "../http/rateLimit";
import {
  readJsonBody,
  sendLinkRequestSchema,
  verifyCodeRequestSchema,
  verifyRequestSchema,
} from "../http/readLimitedJson";
import { rejectCrossOrigin } from "../http/sameOrigin";
import { json, withSetCookie } from "./jsonResponse";

const LINK_INVALID = {
  error: "link_invalid",
  message: "This link no longer works.",
} as const;

const EMAIL_UNAVAILABLE = {
  error: "email_unavailable",
  message: "We couldn't send the email. Try again later.",
} as const;

const EMAIL_BUSY = {
  error: "email_unavailable",
  message: "Sign-in is busy right now. Try again later.",
} as const;

const CODE_DEAD = {
  error: "link_invalid",
  message: "This code no longer works. Send a new one.",
} as const;

const CODE_WRONG = {
  error: "invalid_input",
  message: "That code isn't right.",
} as const;

const CODE_ATTEMPT_LIMIT = 5;

const TURNSTILE_REJECTED = {
  error: "invalid_input",
  message: "Please try again.",
} as const;

function tooMany(retryAfterSeconds: number): Response {
  const response = json(
    {
      error: "rate_limit",
      message: RATE_LIMIT_MESSAGE,
    },
    429,
  );
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}

export async function handleMagicLink(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const body = await readJsonBody(request, sendLinkRequestSchema);
  if (!body.ok) return body.response;

  const auth = readAuthEnv(env);
  if (!auth.isDevelopment) {
    const secret = env.TURNSTILE_SECRET_KEY?.trim() ?? "";
    if (!secret) return json(EMAIL_UNAVAILABLE, 503);
    const token = body.value.turnstileToken.trim();
    if (!token) return json(TURNSTILE_REJECTED, 403);
    const passed = await verifyTurnstile({
      secret,
      token,
      remoteIp: clientIp(request),
    });
    if (!passed) return json(TURNSTILE_REJECTED, 403);
  }

  const email = validateEmail(body.value.email);
  if (!email.ok) return json({ error: "invalid_input", message: email.message }, 400);

  const day = utcDay(now);
  if ((await readDailySendCount(env.DB, day)) >= DAILY_EMAIL_CAP) {
    return json(EMAIL_BUSY, 503);
  }

  const allowance = await consumeSendAllowance(
    env.DB,
    email.email,
    clientIp(request),
    now,
  );
  if (!allowance.ok) return tooMany(allowance.retryAfterSeconds);

  await cleanupAuthRows(env.DB, now);
  await incrementDailySendCount(env.DB, day);
  await env.DB.prepare(
    `UPDATE magic_link_tokens SET consumed_at = ?1 WHERE email = ?2 AND consumed_at IS NULL`,
  )
    .bind(now, email.email)
    .run();

  const token = createToken();
  const code = createSignInCode();
  const tokenHash = await hashToken(token);
  const codeHash = await hashToken(`${email.email}:${code}`);
  await env.DB.prepare(
    `INSERT INTO magic_link_tokens (token_hash, email, created_at, expires_at, code_hash)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
  )
    .bind(tokenHash, email.email, now, now + MAGIC_LINK_TTL_MS, codeHash)
    .run();

  const link = `${new URL(request.url).origin}/sign-in/verify#token=${token}`;
  const delivered = await deliverSignInEmail({
    env,
    ...auth,
    to: email.email,
    link,
    code,
  });
  if (!delivered.ok) return json(EMAIL_UNAVAILABLE, 503);

  if (delivered.devLink) {
    return json(
      { ok: true, devLink: delivered.devLink, devCode: delivered.devCode },
      202,
    );
  }
  return json({ ok: true }, 202);
}

export async function handleVerify(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const body = await readJsonBody(request, verifyRequestSchema);
  if (!body.ok) return json(LINK_INVALID, 410);
  const token = body.value.token;
  if (!isTokenShape(token)) return json(LINK_INVALID, 410);

  const tokenHash = await hashToken(token);
  const consumed = await env.DB.prepare(
    `UPDATE magic_link_tokens SET consumed_at = ?1
       WHERE token_hash = ?2 AND consumed_at IS NULL AND expires_at > ?1
       RETURNING email`,
  )
    .bind(now, tokenHash)
    .first<{ email: string }>();
  if (!consumed) return json(LINK_INVALID, 410);
  return startSessionForEmail(env.DB, consumed.email, now);
}

async function startSessionForEmail(
  db: D1Database,
  email: string,
  now: number,
): Promise<Response> {
  const userId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)
       ON CONFLICT(email) DO NOTHING`,
    )
    .bind(userId, email, now)
    .run();
  const user = await db
    .prepare(`SELECT id FROM users WHERE email = ?1`)
    .bind(email)
    .first<{ id: string }>();
  if (!user) return json(LINK_INVALID, 410);

  const session = await createSession(db, user.id, now);
  const link = await db
    .prepare(`SELECT user_id FROM sleeper_links WHERE user_id = ?1`)
    .bind(user.id)
    .first();
  const next = link ? "/my-leagues" : "/link-sleeper";
  return withSetCookie(json({ next }), session.cookie);
}

export async function handleVerifyCode(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const body = await readJsonBody(request, verifyCodeRequestSchema);
  if (!body.ok) return body.response;
  const email = validateEmail(body.value.email);
  if (!email.ok) return json({ error: "invalid_input", message: email.message }, 400);

  const allowance = await consumeVerifyCodeAllowance(env.DB, clientIp(request), now);
  if (!allowance.ok) return tooMany(allowance.retryAfterSeconds);

  const row = await env.DB.prepare(
    `SELECT token_hash, code_hash, code_attempts FROM magic_link_tokens
       WHERE email = ?1 AND consumed_at IS NULL AND expires_at > ?2
       ORDER BY created_at DESC
       LIMIT 1`,
  )
    .bind(email.email, now)
    .first<{ token_hash: string; code_hash: string | null; code_attempts: number }>();
  if (!row || row.code_attempts >= CODE_ATTEMPT_LIMIT || !row.code_hash) {
    if (row) {
      await env.DB.prepare(
        `UPDATE magic_link_tokens SET consumed_at = ?1 WHERE token_hash = ?2 AND consumed_at IS NULL`,
      )
        .bind(now, row.token_hash)
        .run();
    }
    return json(CODE_DEAD, 410);
  }

  const codeHash = await hashToken(`${email.email}:${body.value.code}`);
  if (codeHash !== row.code_hash) {
    const updated = await env.DB.prepare(
      `UPDATE magic_link_tokens SET code_attempts = code_attempts + 1
         WHERE token_hash = ?1 AND consumed_at IS NULL AND code_attempts < ?2`,
    )
      .bind(row.token_hash, CODE_ATTEMPT_LIMIT)
      .run();
    if (!updated.meta.changes) return json(CODE_DEAD, 410);
    return json(CODE_WRONG, 400);
  }

  const consumed = await env.DB.prepare(
    `UPDATE magic_link_tokens SET consumed_at = ?1
       WHERE token_hash = ?2 AND code_hash = ?3 AND consumed_at IS NULL
         AND expires_at > ?1 AND code_attempts < ?4
       RETURNING email`,
  )
    .bind(now, row.token_hash, codeHash, CODE_ATTEMPT_LIMIT)
    .first<{ email: string }>();
  if (!consumed) return json(CODE_DEAD, 410);
  return startSessionForEmail(env.DB, consumed.email, now);
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  await deleteSession(env.DB, request);
  return withSetCookie(
    new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }),
    clearSessionCookie(),
  );
}
