import type {
  ManagerProfilePreviewResponse,
  ManagerProfileResponse,
} from "../../../shared/api/managerProfile";
import type { PublicApiError } from "../../../shared/api/discovery";

export class ManagerProfileApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ManagerProfileApiError";
    this.code = code;
    this.status = status;
  }
}

function isManagerProfileResponse(value: unknown): value is ManagerProfileResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.league === "object" &&
    record.league !== null &&
    typeof record.managerId === "string" &&
    typeof record.career === "object" &&
    record.career !== null &&
    Array.isArray(record.seasonHistory) &&
    typeof record.h2hPreview === "object" &&
    record.h2hPreview !== null &&
    Array.isArray(record.firstRoundDrafts) &&
    Array.isArray(record.mostRosteredPlayers)
  );
}

function isManagerPreview(value: unknown): value is ManagerProfilePreviewResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.managerId === "string" &&
    typeof record.seasonCount === "number" &&
    typeof record.career === "object" &&
    record.career !== null
  );
}

export async function fetchManagerPreview(
  leagueId: string,
  managerId: string,
  signal?: AbortSignal,
): Promise<ManagerProfilePreviewResponse> {
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/managers/${encodeURIComponent(managerId)}/preview`,
    { signal },
  );
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new ManagerProfileApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isManagerPreview(json)) {
    throw new ManagerProfileApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

export async function fetchManagerProfile(
  leagueId: string,
  managerId: string,
  signal?: AbortSignal,
): Promise<ManagerProfileResponse> {
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/managers/${encodeURIComponent(managerId)}`,
    { signal },
  );
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new ManagerProfileApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isManagerProfileResponse(json)) {
    throw new ManagerProfileApiError("malformed", "Response failed validation", 502);
  }
  return json;
}
