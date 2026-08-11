import { z } from "zod";
import type { ZodType } from "zod";
import { SleeperValidationError } from "./errors";

export function parseWithSchema<T>(
  schema: ZodType<T>,
  raw: unknown,
  endpoint: string,
): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new SleeperValidationError({
      endpoint,
      causeMessage: result.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
        .join("; "),
    });
  }
  return result.data;
}

export function parseArrayWithSchema<T>(
  schema: ZodType<T>,
  raw: unknown,
  endpoint: string,
): T[] {
  return parseWithSchema(z.array(schema), raw, endpoint);
}
