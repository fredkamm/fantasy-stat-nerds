import {
  SESSION_TTL_MS,
  type BillingSummary,
  type MeResponse,
} from "../../shared/api/account";
import type { ProPlanKey } from "../../shared/api/billing";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import { clearSessionCookie, readSessionCookie, sessionCookie } from "./cookies";
import { createToken, hashToken } from "./tokens";

const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

type AccountUser = {
  id: string;
  email: string;
  plan: "free" | "pro";
};

type SleeperLinkRow = {
  userId: string;
  username: string;
  avatar: string | null;
};

type ResolvedSession = {
  user: AccountUser;
  sleeper: SleeperLinkRow | null;
  billing: BillingSummary | null;
  expiresAt: number;
  setCookie: string | null;
};

type SessionJoin = {
  user_id: string;
  email: string;
  plan: "free" | "pro";
  expires_at: number;
  last_seen_at: number;
  sleeper_user_id: string | null;
  sleeper_username: string | null;
  sleeper_avatar: string | null;
  billing_status: string | null;
  billing_period_end: number | null;
  billing_cancel_at_period_end: number | null;
  billing_plan_interval: string | null;
};

function asPlanKey(value: string | null): ProPlanKey | null {
  if (value === "monthly" || value === "six_month" || value === "yearly") return value;
  return null;
}

function toBillingSummary(
  status: string | null,
  periodEnd: number | null,
  cancelAtPeriodEnd: number | null,
  planInterval: string | null,
): BillingSummary | null {
  if (!status) return null;
  const mapped =
    status === "active" || status === "trialing"
      ? "active"
      : status === "past_due" || status === "unpaid"
        ? "past_due"
        : "ended";
  return {
    status: mapped,
    periodEnd,
    cancelAtPeriodEnd: cancelAtPeriodEnd === 1,
    interval: asPlanKey(planInterval),
  };
}

export async function createSession(
  db: D1Database,
  userId: string,
  now: number,
): Promise<{ token: string; cookie: string; expiresAt: number }> {
  const token = createToken();
  const idHash = await hashToken(token);
  const expiresAt = now + SESSION_TTL_MS;
  await db
    .prepare(
      `INSERT INTO sessions (id_hash, user_id, created_at, last_seen_at, expires_at)
       VALUES (?1, ?2, ?3, ?3, ?4)`,
    )
    .bind(idHash, userId, now, expiresAt)
    .run();
  return { token, cookie: sessionCookie(token), expiresAt };
}

export async function deleteSession(db: D1Database, request: Request): Promise<void> {
  const token = readSessionCookie(request);
  if (!token) return;
  const idHash = await hashToken(token);
  await db.prepare(`DELETE FROM sessions WHERE id_hash = ?1`).bind(idHash).run();
}

/**
 * Loads the session. Expired rows are deleted. Activity older than 24h slides
 * the expiry and returns a replacement cookie for the same token.
 */
export async function resolveSession(
  db: D1Database,
  request: Request,
  now: number,
): Promise<ResolvedSession | null> {
  const token = readSessionCookie(request);
  if (!token) return null;
  const idHash = await hashToken(token);
  const row = await db
    .prepare(
      `SELECT u.id AS user_id, u.email, u.plan, s.expires_at, s.last_seen_at,
              l.sleeper_user_id, l.sleeper_username, l.sleeper_avatar,
              b.status AS billing_status, b.current_period_end AS billing_period_end,
              b.cancel_at_period_end AS billing_cancel_at_period_end,
              b.plan_interval AS billing_plan_interval
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN sleeper_links l ON l.user_id = u.id
       LEFT JOIN billing b ON b.user_id = u.id
       WHERE s.id_hash = ?1`,
    )
    .bind(idHash)
    .first<SessionJoin>();

  if (!row) return null;
  if (row.expires_at <= now) {
    await db.prepare(`DELETE FROM sessions WHERE id_hash = ?1`).bind(idHash).run();
    return null;
  }

  let expiresAt = row.expires_at;
  let setCookie: string | null = null;
  if (now - row.last_seen_at > RENEW_AFTER_MS) {
    expiresAt = now + SESSION_TTL_MS;
    await db
      .prepare(
        `UPDATE sessions SET last_seen_at = ?1, expires_at = ?2 WHERE id_hash = ?3`,
      )
      .bind(now, expiresAt, idHash)
      .run();
    setCookie = sessionCookie(token);
  }

  return {
    user: { id: row.user_id, email: row.email, plan: row.plan },
    sleeper:
      row.sleeper_user_id && row.sleeper_username
        ? {
            userId: row.sleeper_user_id,
            username: row.sleeper_username,
            avatar: row.sleeper_avatar,
          }
        : null,
    billing: toBillingSummary(
      row.billing_status,
      row.billing_period_end,
      row.billing_cancel_at_period_end,
      row.billing_plan_interval,
    ),
    expiresAt,
    setCookie,
  };
}

export function toMeResponse(
  session: ResolvedSession,
  proBillingEnabled: boolean,
): MeResponse {
  return {
    user: session.user,
    sleeper: session.sleeper
      ? {
          userId: session.sleeper.userId,
          username: session.sleeper.username,
          avatarUrl: sleeperAvatarUrl(session.sleeper.avatar, "thumb"),
        }
      : null,
    billing: session.billing,
    session: { expiresAt: session.expiresAt },
    proBillingEnabled,
  };
}

export function clearingCookieIfPresent(request: Request): string | null {
  return readSessionCookie(request) ? clearSessionCookie() : null;
}

/** Session lookup for the access gate. */
export async function getSessionUser(
  db: D1Database,
  request: Request,
  now = Date.now(),
): Promise<{
  user: AccountUser;
  sleeperLink: SleeperLinkRow | null;
  setCookie: string | null;
} | null> {
  const session = await resolveSession(db, request, now);
  if (!session) return null;
  return {
    user: session.user,
    sleeperLink: session.sleeper,
    setCookie: session.setCookie,
  };
}
