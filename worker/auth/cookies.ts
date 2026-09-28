import { SESSION_TTL_MS } from "../../shared/api/account";

export const SESSION_COOKIE = "fsn_session";
export const SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function readSessionCookie(request: Request): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) !== SESSION_COOKIE) continue;
    const value = trimmed.slice(eq + 1);
    return value || null;
  }
  return null;
}
