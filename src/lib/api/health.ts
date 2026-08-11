import type { HealthResponse } from "../../../shared/types/health";

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    record.status === "ok" &&
    typeof record.service === "string" &&
    typeof record.timestamp === "string"
  );
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health");

  if (!response.ok) {
    throw new Error(`Health request failed (${response.status})`);
  }

  const json: unknown = await response.json();

  if (!isHealthResponse(json)) {
    throw new Error("Health response failed validation");
  }

  return json;
}
