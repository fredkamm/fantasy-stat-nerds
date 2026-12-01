import type { PortfolioResponse } from "../../../shared/api/portfolio";
import type { PublicApiError } from "../../../shared/api/discovery";

export class PortfolioApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "PortfolioApiError";
    this.code = code;
    this.status = status;
  }
}

function isPortfolioResponse(value: unknown): value is PortfolioResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.user === "object" &&
    record.user !== null &&
    Array.isArray(record.leagues) &&
    Array.isArray(record.shares) &&
    record.scope === "current_rosters" &&
    typeof record.coverage === "object" &&
    record.coverage !== null &&
    typeof record.summary === "object" &&
    record.summary !== null
  );
}

async function parsePortfolioJson(response: Response): Promise<PortfolioResponse> {
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new PortfolioApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isPortfolioResponse(json)) {
    throw new PortfolioApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

export async function fetchUserPortfolio(
  userId: string,
  signal?: AbortSignal,
): Promise<PortfolioResponse> {
  const response = await fetch(`/api/users/${encodeURIComponent(userId)}/portfolio`, {
    signal,
  });
  return parsePortfolioJson(response);
}
