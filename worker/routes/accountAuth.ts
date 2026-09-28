import { MAGIC_LINK_TTL_MS } from "../../shared/api/account";
import { validateEmail } from "../../shared/validation/email";
import { readAuthEnv } from "../env";
import { deliverSignInEmail } from "../auth/email";
import { cleanupAuthRows, consumeSendAllowance } from "../auth/rateLimit";
import { clearSessionCookie } from "../auth/cookies";
import {
  clearingCookieIfPresent,
  createSession,
  deleteSession,
  resolveSession,
  toMeResponse,
} from "../auth/sessions";
import { createToken, hashToken, isTokenShape } from "../auth/tokens";
import { clientIp } from "../http/rateLimit";
import { readLimitedJson } from "../http/readLimitedJson";
import { rejectCrossOrigin } from "../http/sameOrigin";
import { json, withSetCookie } from "./jsonResponse";

const LINK_INVALID = {
  error: "link_invalid",
  message: "This link no longer works.",
} as const;

const EMAIL_UNAVAILABLE = {
  error: "email_unavailable",
  message: "We couldn't send the email. Try again in a few minutes.",
} as const;

function tooMany(retryAfterSeconds: number): Response {
  const response = json(
    {
      error: "rate_limit",
      message: "Too many link requests. Try again in a few minutes.",
    },
    429,
  );
  const headers = new Headers(response.headers);
  headers.set("Retry-After", String(retryAfterSeconds));
  return new Response(response.body, { status: 429, headers });
}

export async function handleMagicLink(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const body = await readLimitedJson(request);
  if (!body.ok) return body.response;
  const emailRaw =
    typeof body.value === "object" && body.value && "email" in body.value
      ? String((body.value as { email: unknown }).email ?? "")
      : "";
  const email = validateEmail(emailRaw);
  if (!email.ok) return json({ error: "invalid_input", message: email.message }, 400);

  const allowance = await consumeSendAllowance(
    env.DB,
    email.email,
    clientIp(request),
    now,
  );
  if (!allowance.ok) return tooMany(allowance.retryAfterSeconds);

  await cleanupAuthRows(env.DB, now);
  await env.DB.prepare(
    `UPDATE magic_link_tokens SET consumed_at = ?1 WHERE email = ?2 AND consumed_at IS NULL`,
  )
    .bind(now, email.email)
    .run();

  const token = createToken();
  const tokenHash = await hashToken(token);
  await env.DB.prepare(
    `INSERT INTO magic_link_tokens (token_hash, email, created_at, expires_at)
       VALUES (?1, ?2, ?3, ?4)`,
  )
    .bind(tokenHash, email.email, now, now + MAGIC_LINK_TTL_MS)
    .run();

  const link = `${new URL(request.url).origin}/sign-in/verify#token=${token}`;
  const auth = readAuthEnv(env);
  const delivered = await deliverSignInEmail({
    ...auth,
    to: email.email,
    link,
  });
  if (!delivered.ok) return json(EMAIL_UNAVAILABLE, 503);

  return json(
    delivered.devLink ? { ok: true, devLink: delivered.devLink } : { ok: true },
    202,
  );
}

export async function handleVerify(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const body = await readLimitedJson(request);
  if (!body.ok) return json(LINK_INVALID, 410);
  const token =
    typeof body.value === "object" && body.value && "token" in body.value
      ? String((body.value as { token: unknown }).token ?? "")
      : "";
  if (!isTokenShape(token)) return json(LINK_INVALID, 410);

  const tokenHash = await hashToken(token);
  const consumed = await env.DB.prepare(
    `UPDATE magic_link_tokens SET consumed_at = ?1
       WHERE token_hash = ?2 AND consumed_at IS NULL AND expires_at >= ?1
       RETURNING email`,
  )
    .bind(now, tokenHash)
    .first<{ email: string }>();
  if (!consumed) return json(LINK_INVALID, 410);

  const userId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3)
       ON CONFLICT(email) DO NOTHING`,
  )
    .bind(userId, consumed.email, now)
    .run();
  const user = await env.DB.prepare(`SELECT id FROM users WHERE email = ?1`)
    .bind(consumed.email)
    .first<{ id: string }>();
  if (!user) return json(LINK_INVALID, 410);

  const session = await createSession(env.DB, user.id, now);
  const link = await env.DB.prepare(
    `SELECT user_id FROM sleeper_links WHERE user_id = ?1`,
  )
    .bind(user.id)
    .first();
  const next = link ? "/my-leagues" : "/link-sleeper";
  return withSetCookie(json({ next }), session.cookie);
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  await deleteSession(env.DB, request);
  return withSetCookie(new Response(null, { status: 204 }), clearSessionCookie());
}

export async function handleMe(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const session = await resolveSession(env.DB, request, now);
  if (!session) {
    return withSetCookie(
      json({ error: "auth_required", message: "Sign in to continue." }, 401),
      clearingCookieIfPresent(request),
    );
  }
  return withSetCookie(json(toMeResponse(session)), session.setCookie);
}
