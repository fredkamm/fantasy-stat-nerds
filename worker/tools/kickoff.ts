export function kickoffMs(
  startTime: number | null | undefined,
  dateTime: string | null | undefined,
): number | null {
  if (typeof startTime === "number" && Number.isFinite(startTime) && startTime > 0) {
    return startTime < 1_000_000_000_000
      ? Math.round(startTime * 1000)
      : Math.round(startTime);
  }
  if (!dateTime) return null;
  const parsed = Date.parse(dateTime.replace("Z", "+00:00"));
  return Number.isFinite(parsed) ? parsed : null;
}
