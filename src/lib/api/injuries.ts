import type { InjuriesResponse } from "../../../shared/api/injuries";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isInjuries(value: unknown): value is InjuriesResponse {
  return (
    isRecord(value) &&
    (typeof value.week === "number" || value.week === null) &&
    typeof value.checkedAt === "number" &&
    Array.isArray(value.leagues)
  );
}

export async function fetchInjuries(
  leagueId?: string,
  signal?: AbortSignal,
): Promise<InjuriesResponse> {
  const query = leagueId ? `?leagueId=${encodeURIComponent(leagueId)}` : "";
  const response = await fetch(`/api/tools/injuries${query}`, { signal });
  return parseApiJson(response, isInjuries);
}
