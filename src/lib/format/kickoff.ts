/** Kickoff and "Checked" times in the browser's local zone, like "Sun 1:00 PM". */
export function formatKickoff(epochMs: number | null | undefined): string | null {
  if (epochMs == null) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).formatToParts(new Date(epochMs));
  const weekday = parts.find((part) => part.type === "weekday")?.value ?? "";
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "";
  const dayPeriod = parts.find((part) => part.type === "dayPeriod")?.value ?? "";
  return `${weekday} ${hour}:${minute} ${dayPeriod}`.replace(/\s+/g, " ").trim();
}
