/* eslint-disable react-refresh/only-export-components -- one shared list module */
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { EmptyState } from "../ui/EmptyState";

/** Clear leagues above the sign-in card, then two faded rows behind it. */
export const PUBLIC_LEAGUE_CLEAR = 3;
export const PUBLIC_LEAGUE_PEEK = 2;

const PANEL_NOTES_CLASS =
  "space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--accent) bg-(--surface) px-4 py-3 text-sm text-(--text-secondary)";

export function compareBySleeperOrder(
  a: DiscoveryLeagueCard,
  b: DiscoveryLeagueCard,
): number {
  const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;
  return (a.name ?? "").localeCompare(b.name ?? "");
}

export function NoNflLeagues() {
  return (
    <EmptyState
      title="No NFL leagues found"
      description="This user has no leagues for the current Sleeper NFL season (and no prior-season fallback)."
    />
  );
}

export function LeagueNotes({
  notes,
  className = PANEL_NOTES_CLASS,
}: {
  notes: string[];
  className?: string;
}) {
  if (notes.length === 0) return null;
  return (
    <ul className={className}>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

export type LeagueTypeFilter = "all" | "Dynasty" | "Keeper" | "Redraft" | "other";
export type LeagueSort = "sleeper" | "oldest" | "newest";

export const SORT_LABEL: Record<LeagueSort, string> = {
  sleeper: "Sort: Sleeper order",
  oldest: "Sort: Oldest first",
  newest: "Sort: Newest first",
};

const SORT_WORD: Record<LeagueSort, string> = {
  sleeper: "SLEEPER",
  oldest: "OLDEST",
  newest: "NEWEST",
};

export function sortWord(sort: LeagueSort): string {
  return SORT_WORD[sort];
}

export function nextSort(sort: LeagueSort): LeagueSort {
  if (sort === "sleeper") return "oldest";
  if (sort === "oldest") return "newest";
  return "sleeper";
}

const TYPE_ORDER: Array<"Dynasty" | "Keeper" | "Redraft"> = [
  "Dynasty",
  "Keeper",
  "Redraft",
];

export type LeagueTypeOption = {
  value: LeagueTypeFilter;
  label: string;
  count: number;
};

function seasonKey(season: string | null): string {
  return season ?? "";
}

function tipIdKey(league: DiscoveryLeagueCard): bigint {
  try {
    return BigInt(league.leagueSeasonId);
  } catch {
    return 0n;
  }
}

export function compareLeagues(
  a: DiscoveryLeagueCard,
  b: DiscoveryLeagueCard,
  sort: LeagueSort,
): number {
  if (sort === "sleeper") return compareBySleeperOrder(a, b);

  const seasonCmp = seasonKey(a.season).localeCompare(seasonKey(b.season));
  if (seasonCmp !== 0) {
    return sort === "newest" ? -seasonCmp : seasonCmp;
  }

  const ageA = a.leagueAgeYears;
  const ageB = b.leagueAgeYears;
  if (ageA != null && ageB != null && ageA !== ageB) {
    return sort === "newest" ? ageA - ageB : ageB - ageA;
  }
  if (ageA != null && ageB == null) return -1;
  if (ageA == null && ageB != null) return 1;

  const tipA = tipIdKey(a);
  const tipB = tipIdKey(b);
  if (tipA !== tipB) {
    if (sort === "newest") return tipA > tipB ? -1 : 1;
    return tipA < tipB ? -1 : 1;
  }

  return (a.name ?? "").localeCompare(b.name ?? "");
}

export function leagueTypeOptions(leagues: DiscoveryLeagueCard[]): LeagueTypeOption[] {
  const counts = new Map<"Dynasty" | "Keeper" | "Redraft" | "other", number>();
  for (const league of leagues) {
    const key = league.leagueType ?? "other";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const present: Array<"Dynasty" | "Keeper" | "Redraft" | "other"> = TYPE_ORDER.filter(
    (type) => counts.has(type),
  );
  if (counts.has("other")) present.push("other");

  return [
    { value: "all", label: "All", count: leagues.length },
    ...present.map((type) => ({
      value: type,
      label: type === "other" ? "Other" : type,
      count: counts.get(type) ?? 0,
    })),
  ];
}

export function filterLeagues(
  leagues: DiscoveryLeagueCard[],
  typeFilter: LeagueTypeFilter,
  sort: LeagueSort,
): DiscoveryLeagueCard[] {
  let list = leagues;
  if (typeFilter === "other") {
    list = list.filter((league) => league.leagueType == null);
  } else if (typeFilter !== "all") {
    list = list.filter((league) => league.leagueType === typeFilter);
  }
  return [...list].sort((a, b) => compareLeagues(a, b, sort));
}
