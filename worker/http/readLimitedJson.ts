import { z } from "zod";
import type {
  SendLinkRequest,
  SleeperLinkRequest,
  VerifyCodeRequest,
  VerifyRequest,
} from "../../shared/api/account";
import { invalidInput } from "../routes/jsonResponse";

const MAX_BODY_BYTES = 4096;

export const sendLinkRequestSchema: z.ZodType<SendLinkRequest> = z.object({
  email: z.string(),
  turnstileToken: z.string().max(2048),
});

export const verifyRequestSchema: z.ZodType<VerifyRequest> = z.object({
  token: z.string(),
});

export const verifyCodeRequestSchema: z.ZodType<VerifyCodeRequest> = z.object({
  email: z.string(),
  code: z.string().regex(/^\d{6}$/),
});

export const sleeperLinkRequestSchema: z.ZodType<SleeperLinkRequest> = z.object({
  username: z.string(),
});

export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ ok: true; value: T } | { ok: false; response: Response }> {
  const declared = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return { ok: false, response: invalidInput("Request body is too large.") };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return { ok: false, response: invalidInput("Request body is too large.") };
  }

  let json: unknown = {};
  if (text) {
    try {
      json = JSON.parse(text) as unknown;
    } catch {
      return { ok: false, response: invalidInput("Request body must be JSON.") };
    }
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, response: invalidInput("Request body must be JSON.") };
  }
  return { ok: true, value: parsed.data };
}
