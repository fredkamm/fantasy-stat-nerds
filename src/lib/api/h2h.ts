import type {
  H2hBoardResponse,
  H2hBoardSort,
  H2hPreviewResponse,
  H2hSeriesResponse,
} from "../../../shared/api/h2h";
import type { PublicApiError } from "../../../shared/api/discovery";

export class H2hApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "H2hApiError";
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
    throw new H2hApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string"
        ? err.message
        : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!guard(json)) {
    throw new H2hApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

function isSeries(value: unknown): value is H2hSeriesResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.overall === "object" &&
    record.overall !== null &&
    typeof record.rivalry === "object" &&
    record.rivalry !== null &&
    Array.isArray(record.meetings)
  );
}

function isBoard(value: unknown): value is H2hBoardResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return Array.isArray(record.rows) && typeof record.focus === "object";
}

function isPreview(value: unknown): value is H2hPreviewResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const overall = record.overall;
  if (typeof overall !== "object" || overall === null) return false;
  const scores = overall as Record<string, unknown>;
  return (
    typeof scores.pointsForA === "number" &&
    typeof scores.pointsForB === "number" &&
    (typeof scores.highScoreA === "number" || scores.highScoreA === null) &&
    (typeof scores.highScoreB === "number" || scores.highScoreB === null) &&
    typeof record.meetingCount === "number" &&
    typeof record.regularPointDifferential === "number"
  );
}

export async function fetchH2hPreview(
  leagueId: string,
  managerA: string,
  managerB: string,
): Promise<H2hPreviewResponse> {
  const params = new URLSearchParams({ managerA, managerB });
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/h2h/preview?${params}`,
  );
  return parseJson(response, isPreview);
}

export async function fetchH2hSeries(
  leagueId: string,
  managerA: string,
  managerB: string,
): Promise<H2hSeriesResponse> {
  const params = new URLSearchParams({ managerA, managerB });
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/h2h?${params}`,
  );
  return parseJson(response, isSeries);
}

export async function fetchH2hBoard(
  leagueId: string,
  managerId: string,
  sort: H2hBoardSort = "strongest_rivalry",
): Promise<H2hBoardResponse> {
  const params = new URLSearchParams({ managerId, sort });
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/h2h/board?${params}`,
  );
  return parseJson(response, isBoard);
}
