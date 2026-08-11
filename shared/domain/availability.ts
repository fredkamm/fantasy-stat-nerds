/**
 * Fantasy Stat Nerds has no application database. Sleeper is the source of truth.
 * These helpers describe in-memory data quality only for the current request/calculation.
 */

export type DataUnavailableReason =
  | "missing_field"
  | "unavailable_source"
  | "malformed_source_group"
  | "unsupported_league_format"
  | "partial_historical_chain"
  | "api_request_failure";

export type DataAvailability =
  | { status: "available" }
  | { status: "unavailable"; reason: DataUnavailableReason; message?: string }
  | { status: "partial"; reasons: DataUnavailableReason[]; message?: string };

export type MaybeValue<T> =
  | { kind: "value"; value: T }
  | { kind: "unavailable"; reason: DataUnavailableReason; message?: string };

export function available(): DataAvailability {
  return { status: "available" };
}

export function unavailable(
  reason: DataUnavailableReason,
  message?: string,
): DataAvailability {
  return { status: "unavailable", reason, message };
}

export function partial(
  reasons: DataUnavailableReason[],
  message?: string,
): DataAvailability {
  return { status: "partial", reasons, message };
}

export function valueOf<T>(value: T): MaybeValue<T> {
  return { kind: "value", value };
}

export function missingValue<T = never>(
  reason: DataUnavailableReason = "missing_field",
  message?: string,
): MaybeValue<T> {
  return { kind: "unavailable", reason, message };
}

/** Never coerce missing numeric stats to zero at the domain boundary. */
export function numberOrUnavailable(
  value: number | null | undefined,
  message = "Numeric field missing",
): MaybeValue<number> {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return missingValue("missing_field", message);
  }
  return valueOf(value);
}
