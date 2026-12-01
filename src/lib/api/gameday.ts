import type { GamedayResponse } from "../../../shared/api/gameday";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGameday(value: unknown): value is GamedayResponse {
  return (
    isRecord(value) &&
    (typeof value.week === "number" || value.week === null) &&
    typeof value.date === "string" &&
    typeof value.checkedAt === "number" &&
    (typeof value.firstKickoff === "number" || value.firstKickoff === null) &&
    typeof value.slateFinal === "boolean" &&
    Array.isArray(value.leagues) &&
    Array.isArray(value.reports) &&
    typeof value.fresh === "boolean"
  );
}

export async function fetchGameday(options?: {
  leagueIds?: string[];
  fresh?: boolean;
  signal?: AbortSignal;
}): Promise<GamedayResponse> {
  const params = new URLSearchParams();
  if (options?.leagueIds && options.leagueIds.length > 0) {
    params.set("leagueIds", options.leagueIds.join(","));
  }
  if (options?.fresh) params.set("fresh", "1");
  const query = params.size > 0 ? `?${params}` : "";
  const response = await fetch(`/api/tools/gameday${query}`, { signal: options?.signal });
  return parseApiJson(response, isGameday);
}
