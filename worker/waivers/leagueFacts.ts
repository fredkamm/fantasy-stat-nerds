function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function isDynastyLeague(
  settings: Record<string, unknown> | null | undefined,
): boolean {
  const kind = settings?.type;
  return kind === 2 || kind === "2";
}

export function isFaabLeague(
  settings: Record<string, unknown> | null | undefined,
): boolean {
  const waiverType = settings?.waiver_type;
  return waiverType === 2 || waiverType === "2";
}

export function faabBudget(
  settings: Record<string, unknown> | null | undefined,
): number | null {
  const budget = asNumber(settings?.waiver_budget);
  return budget == null ? null : Math.trunc(budget);
}
