import type {
  DiscoveryResponse,
  LeagueSummaryResponse,
  PublicApiError,
} from "../../../shared/api/discovery";
import { readResponseJson } from "./readJson";

export class DiscoveryApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "DiscoveryApiError";
    this.code = code;
    this.status = status;
  }
}

function isDiscoveryResponse(value: unknown): value is DiscoveryResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.user === "object" &&
    record.user !== null &&
    Array.isArray(record.leagues) &&
    Array.isArray(record.notes)
  );
}

function isLeagueSummaryResponse(value: unknown): value is LeagueSummaryResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.league === "object" && record.league !== null;
}

async function parseApiJson<T>(
  response: Response,
  guard: (value: unknown) => value is T,
): Promise<T> {
  const json: unknown = await readResponseJson(response);
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new DiscoveryApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!guard(json)) {
    throw new DiscoveryApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

export async function fetchDiscoveryByUsername(
  username: string,
): Promise<DiscoveryResponse> {
  const response = await fetch(
    `/api/discovery/by-username/${encodeURIComponent(username)}`,
  );
  return parseApiJson(response, isDiscoveryResponse);
}

export async function fetchDiscoveryByUserId(userId: string): Promise<DiscoveryResponse> {
  const response = await fetch(`/api/discovery/by-user-id/${encodeURIComponent(userId)}`);
  return parseApiJson(response, isDiscoveryResponse);
}

export async function fetchLeagueSummary(
  leagueId: string,
): Promise<LeagueSummaryResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}`);
  return parseApiJson(response, isLeagueSummaryResponse);
}
