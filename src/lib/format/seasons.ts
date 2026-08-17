/**
 * Collapse season labels into readable ranges.
 * ["2019","2020","2021","2026"] → "2019–2021, 2026"
 */
export function formatSeasonSpan(seasons: string[]): string {
  const years = [
    ...new Set(
      seasons
        .map((value) => Number.parseInt(value, 10))
        .filter((year) => Number.isFinite(year)),
    ),
  ].sort((a, b) => a - b);

  if (years.length === 0) {
    const cleaned = seasons.map((s) => s.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned.join(", ") : "";
  }

  const ranges: string[] = [];
  let start = years[0]!;
  let prev = years[0]!;

  for (let i = 1; i < years.length; i += 1) {
    const year = years[i]!;
    if (year === prev + 1) {
      prev = year;
      continue;
    }
    ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = year;
    prev = year;
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);

  return ranges.join(", ");
}

/** League age next to the title: "1 season", "5 seasons", … */
export function formatLeagueAge(leagueAgeYears: number): string {
  const n = Math.trunc(leagueAgeYears);
  if (!Number.isFinite(n) || n < 1) return String(leagueAgeYears);
  return n === 1 ? "1 season" : `${n} seasons`;
}

/** Tenure under a manager name: "8 seasons · 2019–2026" plus co-owner years. */
export function formatManagerTenure(
  seasons: string[] | undefined,
  coOwnerSeasons: string[] | undefined,
): string | null {
  const parts: string[] = [];
  if (seasons && seasons.length > 0) {
    parts.push(`${formatLeagueAge(seasons.length)} · ${formatSeasonSpan(seasons)}`);
  }
  if (coOwnerSeasons && coOwnerSeasons.length > 0) {
    parts.push(`Co-owner ${formatSeasonSpan(coOwnerSeasons)}`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}
