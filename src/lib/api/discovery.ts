import type {
  DiscoveryResponse,
  LeagueSummaryResponse,
} from "../../../shared/api/discovery";
import { parseApiJson } from "./parseApiJson";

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

export async function fetchDiscoveryByUsername(
  username: string,
  signal?: AbortSignal,
): Promise<DiscoveryResponse> {
  const response = await fetch(
    `/api/discovery/by-username/${encodeURIComponent(username)}`,
    { signal },
  );
  return parseApiJson(response, isDiscoveryResponse);
}

export async function fetchDiscoveryByUserId(
  userId: string,
  signal?: AbortSignal,
): Promise<DiscoveryResponse> {
  const response = await fetch(
    `/api/discovery/by-user-id/${encodeURIComponent(userId)}`,
    { signal },
  );
  return parseApiJson(response, isDiscoveryResponse);
}

export async function fetchLeagueSummary(
  leagueId: string,
  signal?: AbortSignal,
): Promise<LeagueSummaryResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}`, {
    signal,
  });
  return parseApiJson(response, isLeagueSummaryResponse);
}
