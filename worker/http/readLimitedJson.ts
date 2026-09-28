import { invalidInput } from "../routes/jsonResponse";

export async function readLimitedJson(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  const text = await request.text();
  if (text.length > 4096) {
    return { ok: false, response: invalidInput("Request body is too large.") };
  }
  if (!text) return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: invalidInput("Request body must be JSON.") };
  }
}
