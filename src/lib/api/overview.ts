import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import type { PublicApiError } from "../../../shared/api/discovery";

export class OverviewApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "OverviewApiError";
    this.code = code;
    this.status = status;
  }
}

function isOverviewResponse(value: unknown): value is LeagueOverviewResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.league === "object" &&
    record.league !== null &&
    Array.isArray(record.managers) &&
    Array.isArray(record.seasonTimeline) &&
    typeof record.membershipCounts === "object" &&
    record.membershipCounts !== null &&
    typeof record.leaderboards === "object" &&
    record.leaderboards !== null
  );
}

export async function fetchLeagueOverview(leagueId: string): Promise<LeagueOverviewResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}/overview`);
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new OverviewApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string" ? err.message : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isOverviewResponse(json)) {
    throw new OverviewApiError("malformed", "Response failed validation", 502);
  }
  return json;
}
