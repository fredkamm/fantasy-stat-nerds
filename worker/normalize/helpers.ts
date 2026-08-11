import type { DataAvailability, DataUnavailableReason } from "../../shared/domain/availability";
import { available, partial, unavailable } from "../../shared/domain/availability";

export function mergeAvailability(...items: DataAvailability[]): DataAvailability {
  const reasons = new Set<DataUnavailableReason>();
  let anyUnavailable = false;
  let anyPartial = false;
  let anyAvailable = false;
  const messages: string[] = [];

  for (const item of items) {
    if (item.status === "available") {
      anyAvailable = true;
      continue;
    }
    if (item.status === "unavailable") {
      anyUnavailable = true;
      reasons.add(item.reason);
      if (item.message) messages.push(item.message);
      continue;
    }
    anyPartial = true;
    for (const reason of item.reasons) reasons.add(reason);
    if (item.message) messages.push(item.message);
  }

  if (!anyUnavailable && !anyPartial) return available();
  if (anyUnavailable && !anyAvailable && !anyPartial) {
    const [first] = [...reasons];
    return unavailable(first ?? "unavailable_source", messages.join("; ") || undefined);
  }
  return partial([...reasons], messages.join("; ") || undefined);
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function optionalString(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  return value;
}
