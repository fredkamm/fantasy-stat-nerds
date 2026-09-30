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

export async function fetchInjuries(): Promise<InjuriesResponse> {
  const response = await fetch("/api/tools/injuries");
  return parseApiJson(response, isInjuries);
}
