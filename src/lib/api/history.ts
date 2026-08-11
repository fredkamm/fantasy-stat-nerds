import type { PublicApiError } from "../../../shared/api/discovery";
import type { AssembledLeagueHistoryResponse } from "../../../shared/api/history";
import { DiscoveryApiError } from "./discovery";

function isHistoryResponse(value: unknown): value is AssembledLeagueHistoryResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.requestedLeagueId === "string" &&
    Array.isArray(record.seasons) &&
    typeof record.partialData === "boolean" &&
    typeof record.requestSummary === "object" &&
    record.requestSummary !== null
  );
}

export async function fetchLeagueHistory(
  leagueId: string,
  options?: { groups?: string[] },
): Promise<AssembledLeagueHistoryResponse> {
  const params = new URLSearchParams();
  if (options?.groups?.length) {
    params.set("groups", options.groups.join(","));
  }
  const query = params.toString();
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/history${query ? `?${query}` : ""}`,
  );
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new DiscoveryApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string" ? err.message : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!isHistoryResponse(json)) {
    throw new DiscoveryApiError("malformed", "History response failed validation", 502);
  }
  return json;
}
