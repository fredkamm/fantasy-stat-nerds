import { json } from "../routes/jsonResponse";

/** POST/PUT under account routes must come from this site. */
export function rejectCrossOrigin(request: Request): Response | null {
  const origin = request.headers.get("Origin");
  const expected = new URL(request.url).origin;
  if (origin === expected) return null;
  return json({ error: "forbidden_origin", message: "This request was blocked." }, 403);
}
