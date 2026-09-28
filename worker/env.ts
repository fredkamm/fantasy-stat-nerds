/**
 * Validated access to Worker bindings / vars.
 * Public Vite env (`import.meta.env.VITE_*`) never appears here.
 * Secrets belong in `.dev.vars` / Cloudflare secrets — not in client bundles.
 */
export type WorkerRuntimeEnv = {
  appName: string;
};

export type AuthRuntimeEnv = {
  isDevelopment: boolean;
  resendApiKey: string | null;
  emailFrom: string;
};

export function readAuthEnv(env: Env): AuthRuntimeEnv {
  const environment = env.ENVIRONMENT?.trim() || "production";
  return {
    isDevelopment: environment === "development",
    resendApiKey: env.RESEND_API_KEY?.trim() || null,
    emailFrom:
      env.AUTH_EMAIL_FROM?.trim() || "Fantasy Stat Nerds <signin@fantasystatnerds.com>",
  };
}

export function readWorkerEnv(env: Env): WorkerRuntimeEnv {
  const appName = env.APP_NAME?.trim();

  if (!appName) {
    throw new Error("Missing required Worker var: APP_NAME");
  }

  return { appName };
}
