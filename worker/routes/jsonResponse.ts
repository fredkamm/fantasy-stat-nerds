import type { PublicApiError } from "../../shared/api/discovery";
import { toPublicSleeperError } from "../sleeper";

export function json(data: unknown, status = 200, cacheable = false): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": cacheable ? "public, max-age=90" : "no-store",
    },
  });
}

export function invalidInput(message: string): Response {
  return json({ error: "invalid_input", message } satisfies PublicApiError, 400);
}

function statusForPublicError(error: PublicApiError["error"]): number {
  switch (error) {
    case "not_found":
      return 404;
    case "rate_limit":
      return 429;
    case "validation":
      return 502;
    case "unavailable":
      return 503;
    case "invalid_input":
      return 400;
    default:
      return 502;
  }
}

export function sleeperErrorResponse(error: unknown): Response {
  const publicError = toPublicSleeperError(error);
  return json(publicError, statusForPublicError(publicError.error));
}

export function methodNotAllowed(
  request: Request,
  ...allowed: string[]
): Response | null {
  if (allowed.includes(request.method)) return null;
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: allowed.join(", ") },
  });
}

export function withSetCookie(
  response: Response,
  cookie: string | null,
  cacheControl?: string,
): Response {
  if (!cookie && cacheControl == null) return response;
  const headers = new Headers(response.headers);
  if (cookie) headers.append("Set-Cookie", cookie);
  if (cacheControl != null) headers.set("Cache-Control", cacheControl);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
