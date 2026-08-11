/**
 * Validated access to Worker bindings / vars.
 * Public Vite env (`import.meta.env.VITE_*`) never appears here.
 * Secrets belong in `.dev.vars` / Cloudflare secrets — not in client bundles.
 */
export type WorkerRuntimeEnv = {
  appName: string;
};

export function readWorkerEnv(env: Env): WorkerRuntimeEnv {
  const appName = env.APP_NAME?.trim();

  if (!appName) {
    throw new Error("Missing required Worker var: APP_NAME");
  }

  return { appName };
}
