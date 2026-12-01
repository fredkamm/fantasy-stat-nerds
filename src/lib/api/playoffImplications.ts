import type { PlayoffImplicationsResponse } from "../../../shared/api/playoffImplications";
import type { PublicApiError } from "../../../shared/api/discovery";

export class PlayoffImplicationsApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "PlayoffImplicationsApiError";
    this.code = code;
    this.status = status;
  }
}

function isImplications(value: unknown): value is PlayoffImplicationsResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.support === "string" &&
    Array.isArray(record.teams) &&
    typeof record.league === "object" &&
    record.league !== null
  );
}

export async function fetchPlayoffImplications(
  leagueId: string,
  season: string,
  signal?: AbortSignal,
): Promise<PlayoffImplicationsResponse> {
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/seasons/${encodeURIComponent(season)}/playoff-implications`,
    { signal },
  );
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new PlayoffImplicationsApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isImplications(json)) {
    throw new PlayoffImplicationsApiError("malformed", "Response failed validation", 502);
  }
  return json;
}
