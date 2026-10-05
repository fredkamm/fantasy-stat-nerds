import { isProBillingEnabled } from "../env";
import { clearingCookieIfPresent, getSessionUser } from "./sessions";
import { json, withSetCookie } from "../routes/jsonResponse";

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export function authRequired(request: Request): Response {
  return withSetCookie(
    json({ error: "auth_required", message: "Sign in to continue." }, 401),
    clearingCookieIfPresent(request),
  );
}

export async function requireSession(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<SessionUser | Response> {
  const session = await getSessionUser(env.DB, request, now);
  if (!session) return authRequired(request);
  return session;
}

export async function withSession(
  request: Request,
  env: Env,
  handler: (session: SessionUser) => Promise<Response>,
  now = Date.now(),
): Promise<Response> {
  const session = await requireSession(request, env, now);
  if (session instanceof Response) return session;
  const response = await handler(session);
  return withSetCookie(response, session.setCookie, "private, no-store");
}

async function requirePro(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<SessionUser | Response> {
  const session = await requireSession(request, env, now);
  if (session instanceof Response) return session;
  if (isProBillingEnabled(env) && session.user.plan !== "pro") {
    return withSetCookie(
      json({ error: "pro_required", message: "Pro is required for this tool." }, 403),
      session.setCookie,
      "private, no-store",
    );
  }
  return session;
}

/** Signed in. When Pro billing is enabled, also requires plan pro. Sleeper link is enforced by `handleLinkedTool`. */
export async function withPro(
  request: Request,
  env: Env,
  handler: (session: SessionUser) => Promise<Response>,
  now = Date.now(),
): Promise<Response> {
  const session = await requirePro(request, env, now);
  if (session instanceof Response) return session;
  const response = await handler(session);
  return withSetCookie(response, session.setCookie, "private, no-store");
}
