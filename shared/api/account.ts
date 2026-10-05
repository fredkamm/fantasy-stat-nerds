import type { ProPlanKey } from "./billing";

/** Magic-link lifetime. UI copy and the Worker both read this. */
export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;

/** Sliding session lifetime. */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const MAGIC_LINK_TTL_MINUTES = MAGIC_LINK_TTL_MS / 60_000;
export const SESSION_TTL_DAYS = SESSION_TTL_MS / (24 * 60 * 60 * 1000);

export const RATE_LIMIT_MESSAGE = "Too many link requests. Try again in about an hour.";

type AccountPlan = "free" | "pro";

export type BillingSummary = {
  status: "active" | "past_due" | "ended";
  periodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  interval: ProPlanKey | null;
};

export type MeResponse = {
  user: { id: string; email: string; plan: AccountPlan };
  sleeper: { userId: string; username: string; avatarUrl: string | null } | null;
  billing: BillingSummary | null;
  session: { expiresAt: number };
  proBillingEnabled: boolean;
};

export type SendLinkRequest = { email: string; turnstileToken: string };
export type SendLinkResponse = { ok: true; devLink?: string; devCode?: string };
export type VerifyRequest = { token: string };
export type VerifyCodeRequest = { email: string; code: string };
export type VerifyResponse = { next: "/link-sleeper" | "/my-leagues" };
export type SleeperLinkRequest = { username: string };
