import type { WaiversResponse } from "../../../shared/api/waivers";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isWaivers(value: unknown): value is WaiversResponse {
  return (
    isRecord(value) &&
    (typeof value.week === "number" || value.week === null) &&
    typeof value.checkedAt === "number" &&
    Array.isArray(value.leagues)
  );
}

export async function fetchWaivers(
  leagueId?: string,
  signal?: AbortSignal,
): Promise<WaiversResponse> {
  const query = leagueId ? `?leagueId=${encodeURIComponent(leagueId)}` : "";
  const response = await fetch(`/api/tools/waivers${query}`, { signal });
  return parseApiJson(response, isWaivers);
}
