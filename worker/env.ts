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
  resendApiKey: string | null;
  emailFrom: string;
};

export function readAuthEnv(env: Env): AuthRuntimeEnv {
  const environment: string | undefined = env.ENVIRONMENT;
  return {
    isDevelopment: environment === "development",
    resendApiKey: env.RESEND_API_KEY?.trim() || null,
    emailFrom:
      env.AUTH_EMAIL_FROM?.trim() || "Fantasy Stat Nerds <signin@fantasystatnerds.com>",
  };
}

export type BillingRuntimeEnv = {
  secretKey: string;
  webhookSecret: string;
  priceId: string;
};

/** Null when any Stripe secret is missing. Callers answer 503. */
export function readBillingEnv(env: Env): BillingRuntimeEnv | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim() ?? "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  const priceId = env.STRIPE_PRICE_ID?.trim() ?? "";
  if (!secretKey || !webhookSecret || !priceId) return null;
  return { secretKey, webhookSecret, priceId };
}

export function readWorkerEnv(env: Env): WorkerRuntimeEnv {
  const appName = env.APP_NAME?.trim();

  if (!appName) {
    throw new Error("Missing required Worker var: APP_NAME");
  }

  return { appName };
}
