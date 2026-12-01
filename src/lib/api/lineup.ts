import type { LineupResponse } from "../../../shared/api/lineup";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLineup(value: unknown): value is LineupResponse {
  return (
    isRecord(value) &&
    (typeof value.week === "number" || value.week === null) &&
    typeof value.checkedAt === "number" &&
    typeof value.projectionsAvailable === "boolean" &&
    Array.isArray(value.leagues)
  );
}

export async function fetchLineup(
  leagueId?: string,
  signal?: AbortSignal,
): Promise<LineupResponse> {
  const query = leagueId ? `?leagueId=${encodeURIComponent(leagueId)}` : "";
  const response = await fetch(`/api/tools/lineup${query}`, { signal });
  return parseApiJson(response, isLineup);
}
