/** Magic-link lifetime. UI copy and the Worker both read this. */
export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;

/** Sliding session lifetime. */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const MAGIC_LINK_TTL_MINUTES = MAGIC_LINK_TTL_MS / 60_000;
export const SESSION_TTL_DAYS = SESSION_TTL_MS / (24 * 60 * 60 * 1000);

export const RATE_LIMIT_MESSAGE = "Too many link requests. Try again in about an hour.";

export type AccountPlan = "free" | "pro";

export type MeResponse = {
  user: { id: string; email: string; plan: AccountPlan };
  sleeper: { userId: string; username: string; avatarUrl: string | null } | null;
  session: { expiresAt: number };
};

export type SendLinkRequest = { email: string };
export type SendLinkResponse = { ok: true; devLink?: string };
export type VerifyRequest = { token: string };
export type VerifyResponse = { next: "/link-sleeper" | "/my-leagues" };
export type SleeperLinkRequest = { username: string };

export type AccountErrorCode =
  | "auth_required"
  | "sleeper_link_required"
  | "link_invalid"
  | "email_unavailable"
  | "forbidden_origin";
