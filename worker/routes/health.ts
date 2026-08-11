import type { HealthResponse } from "../../shared/types/health";

export function createHealthResponse(service: string, now = new Date()): HealthResponse {
  return {
    status: "ok",
    service,
    timestamp: now.toISOString(),
  };
}
