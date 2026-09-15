import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import type { PublicApiError } from "../../../shared/api/discovery";
import { readResponseJson } from "./readJson";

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

/**
 * In-flight dedupe plus a tab-lifetime completed result. Overview is expensive
 * (full history walk); dropping the finished promise forced a second Sleeper
 * assembly when the shell warmup finished before the page provider mounted.
 * No TTL — reload / `force` bypasses. Worker HTTP cache is separate (90s).
 */
const overviewInflight = new Map<string, Promise<LeagueOverviewResponse>>();
const overviewCompleted = new Map<string, LeagueOverviewResponse>();

export function peekLeagueOverview(leagueId: string): LeagueOverviewResponse | null {
  return overviewCompleted.get(leagueId) ?? null;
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

async function fetchLeagueOverviewNetwork(
  leagueId: string,
): Promise<LeagueOverviewResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}/overview`);
  try {
    const json: unknown = await readResponseJson(response);
    if (!response.ok) {
      const err = json as PublicApiError;
      throw new OverviewApiError(
        typeof err.error === "string" ? err.error : "unknown",
        typeof err.message === "string"
          ? err.message
          : `Request failed (${response.status})`,
        response.status,
      );
    }
    if (!isOverviewResponse(json)) {
      throw new OverviewApiError("malformed", "Response failed validation", 502);
    }
    return json;
  } catch (error) {
    if (error instanceof OverviewApiError) throw error;
    throw new OverviewApiError(
      "unavailable",
      error instanceof Error ? error.message : "Could not assemble league overview.",
      response.status || 502,
    );
  }
}

export function clearLeagueOverviewCache(leagueId?: string): void {
  if (leagueId) {
    overviewInflight.delete(leagueId);
    overviewCompleted.delete(leagueId);
    return;
  }
  overviewInflight.clear();
  overviewCompleted.clear();
}

export async function fetchLeagueOverview(
  leagueId: string,
  options?: { force?: boolean },
): Promise<LeagueOverviewResponse> {
  if (options?.force) {
    overviewCompleted.delete(leagueId);
    overviewInflight.delete(leagueId);
  } else {
    const cached = overviewCompleted.get(leagueId);
    if (cached) return cached;
    const pending = overviewInflight.get(leagueId);
    if (pending) return pending;
  }

  const request = fetchLeagueOverviewNetwork(leagueId)
    .then((result) => {
      overviewCompleted.set(leagueId, result);
      return result;
    })
    .finally(() => {
      overviewInflight.delete(leagueId);
    });

  overviewInflight.set(leagueId, request);
  return request;
}
