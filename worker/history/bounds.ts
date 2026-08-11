/** Safe maximum seasons walked via previous_league_id in one assembly. */
export const MAX_LEAGUE_CHAIN_LENGTH = 30;

/** Defensive NFL week ceiling when settings omit playoff start. */
export const FALLBACK_MAX_REGULAR_WEEK = 18;

/** Hard cap on transaction rounds fetched for one season. */
export const MAX_TRANSACTION_ROUNDS = 22;

export function isUsablePreviousLeagueId(
  value: string | null | undefined,
): value is string {
  if (value == null) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lowered = trimmed.toLowerCase();
  if (
    lowered === "0" ||
    lowered === "null" ||
    lowered === "undefined" ||
    lowered === "none"
  ) {
    return false;
  }
  if (!/^\d+$/.test(trimmed)) return false;
  // Reject zero-like numeric strings ("00", etc.).
  return Number(trimmed) > 0;
}

export function readSettingsNumber(
  settings: Record<string, unknown> | null | undefined,
  key: string,
): number | null {
  if (!settings) return null;
  const value = settings[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function weekRange(start: number, end: number): number[] {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
  const weeks: number[] = [];
  for (let week = Math.trunc(start); week <= Math.trunc(end); week += 1) {
    weeks.push(week);
  }
  return weeks;
}
