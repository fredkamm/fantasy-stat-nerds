import type { PublicApiError } from "../../../shared/api/discovery";
import { readResponseJson } from "./readJson";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfterSeconds: number | null;

  constructor(
    code: string,
    message: string,
    status: number,
    retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function retryAfterSeconds(response: Response): number | null {
  const raw = response.headers?.get("Retry-After");
  if (!raw) return null;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

export async function parseApiJson<T>(
  response: Response,
  guard: (value: unknown) => value is T,
): Promise<T> {
  const json: unknown = await readResponseJson(response);
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new ApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
      retryAfterSeconds(response),
    );
  }
  if (!guard(json)) {
    throw new ApiError("malformed", "Response failed validation", 502);
  }
  return json;
}
