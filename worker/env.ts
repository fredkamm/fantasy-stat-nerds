import type { ProPlanKey } from "../shared/api/billing";

/**
 * Validated access to Worker bindings / vars.
 * Public Vite env (`import.meta.env.VITE_*`) never appears here.
 * Secrets belong in `.dev.vars` / Cloudflare secrets — not in client bundles.
 */
export type WorkerRuntimeEnv = {
  appName: string;
};

type AuthRuntimeEnv = {
  isDevelopment: boolean;
  emailFrom: string;
};

/** Only reader of `PRO_BILLING_ENABLED`. Unset or anything other than "true" is off. */
export function isProBillingEnabled(env: Env): boolean {
  const raw: string | undefined = env.PRO_BILLING_ENABLED;
  return raw?.trim() === "true";
}

export function readAuthEnv(env: Env): AuthRuntimeEnv {
  const environment: string | undefined = env.ENVIRONMENT;
  return {
    isDevelopment: environment === "development",
    emailFrom:
      env.AUTH_EMAIL_FROM?.trim() || "Fantasy Stat Nerds <signin@fantasystatnerds.com>",
  };
}

export type BillingRuntimeEnv = {
  secretKey: string;
  webhookSecret: string;
  prices: Record<ProPlanKey, string>;
};

/** Null when any Stripe secret is missing. Callers answer 503. */
export function readBillingEnv(env: Env): BillingRuntimeEnv | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim() ?? "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  const monthly = env.STRIPE_PRICE_MONTHLY?.trim() ?? "";
  const sixMonth = env.STRIPE_PRICE_SIX_MONTH?.trim() ?? "";
  const yearly = env.STRIPE_PRICE_YEARLY?.trim() ?? "";
  if (!secretKey || !webhookSecret || !monthly || !sixMonth || !yearly) return null;
  return {
    secretKey,
    webhookSecret,
    prices: { monthly, six_month: sixMonth, yearly },
  };
}

export function readWorkerEnv(env: Env): WorkerRuntimeEnv {
  const appName = env.APP_NAME?.trim();

  if (!appName) {
    throw new Error("Missing required Worker var: APP_NAME");
  }

  return { appName };
}
