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

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 11 → "11th", 21 → "21st", … */
export function formatOrdinal(value: number): string {
  const n = Math.trunc(value);
  if (!Number.isFinite(n) || n < 1) return String(value);

  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;

  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Tenure chip copy: "1st year", "2nd year", … */
export function formatSeasonTenure(seasonsParticipated: number): string {
  return `${formatOrdinal(seasonsParticipated)} year`;
}

/** League age next to the title: "1 season", "5 seasons", … */
export function formatLeagueAge(leagueAgeYears: number): string {
  const n = Math.trunc(leagueAgeYears);
  if (!Number.isFinite(n) || n < 1) return String(leagueAgeYears);
  return n === 1 ? "1 season" : `${n} seasons`;
}
