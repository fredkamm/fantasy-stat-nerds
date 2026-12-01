import type { DraftsHubResponse } from "../../../shared/api/draft";
import type { PublicApiError } from "../../../shared/api/discovery";

export class DraftApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "DraftApiError";
    this.code = code;
    this.status = status;
  }
}

async function parseJson<T>(
  response: Response,
  guard: (value: unknown) => value is T,
): Promise<T> {
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new DraftApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!guard(json)) {
    throw new DraftApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

function isHub(value: unknown): value is DraftsHubResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.league === "object" &&
    record.league !== null &&
    Array.isArray(record.managerDraftHistory) &&
    Array.isArray(record.futurePickLineage)
  );
}

export async function fetchDraftsHub(
  leagueId: string,
  signal?: AbortSignal,
): Promise<DraftsHubResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}/drafts`, {
    signal,
  });
  return parseJson(response, isHub);
}
