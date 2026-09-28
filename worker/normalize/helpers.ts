export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item !== "") ids.push(item);
    else if (typeof item === "number" && Number.isFinite(item)) ids.push(String(item));
  }
  return ids;
}

export function optionalString(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  return value;
}
