const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/** JSON APIs: deny framing; do not load third-party script. */
const API_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export function applySecurityHeaders(
  headers: Headers,
  options?: { api?: boolean },
): void {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  if (options?.api && !headers.has("Content-Security-Policy")) {
    headers.set("Content-Security-Policy", API_CSP);
  }
}

export function withSecurityHeaders(
  response: Response,
  options?: { api?: boolean },
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, options);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function safeInternalErrorResponse(): Response {
  return withSecurityHeaders(
    Response.json(
      { error: "unknown", message: "Request failed." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    ),
    { api: true },
  );
}
