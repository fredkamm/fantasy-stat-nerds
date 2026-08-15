import { ArrowDownUp } from "lucide-react";
import { useMemo, useState } from "react";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { Button } from "../ui/Button";
import { ChipToggleGroup, type ChipOption } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";
import { FilterBar } from "../ui/FilterBar";
import { LeagueDiscoveryCard } from "./LeagueDiscoveryCard";

type LeagueTypeFilter = "all" | "Dynasty" | "Keeper" | "Redraft" | "other";
type LeagueSort = "newest" | "oldest";

const TYPE_ORDER: Array<"Dynasty" | "Keeper" | "Redraft"> = [
  "Dynasty",
  "Keeper",
  "Redraft",
];

type LeaguesPanelProps = {
  leagues: DiscoveryLeagueCard[];
  notes: string[];
};

function seasonKey(season: string | null): string {
  return season ?? "";
}

/** Current-season tip id; snowflake order approximates when this season's league was created. */
function tipIdKey(league: DiscoveryLeagueCard): bigint {
  try {
    return BigInt(league.leagueSeasonId);
  } catch {
    return 0n;
  }
}

function compareLeagues(
  a: DiscoveryLeagueCard,
  b: DiscoveryLeagueCard,
  sort: LeagueSort,
): number {
  const seasonCmp = seasonKey(a.season).localeCompare(seasonKey(b.season));
  if (seasonCmp !== 0) {
    return sort === "newest" ? -seasonCmp : seasonCmp;
  }

  // Prefer league age (how many seasons the league has run). Newest = fewer seasons.
  const ageA = a.leagueAgeYears;
  const ageB = b.leagueAgeYears;
  if (ageA != null && ageB != null && ageA !== ageB) {
    return sort === "newest" ? ageA - ageB : ageB - ageA;
  }
  if (ageA != null && ageB == null) return -1;
  if (ageA == null && ageB != null) return 1;

  // Fallback when age is missing: higher tip id ≈ more recently created season tip.
  const tipA = tipIdKey(a);
  const tipB = tipIdKey(b);
  if (tipA !== tipB) {
    if (sort === "newest") return tipA > tipB ? -1 : 1;
    return tipA < tipB ? -1 : 1;
  }

  return (a.name ?? "").localeCompare(b.name ?? "");
}

export function LeaguesPanel({ leagues, notes }: LeaguesPanelProps) {
  const [typeFilter, setTypeFilter] = useState<LeagueTypeFilter>("all");
  const [sort, setSort] = useState<LeagueSort>("oldest");

  const typeOptions = useMemo((): ChipOption<LeagueTypeFilter>[] => {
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
  }, [leagues]);

  const filtered = useMemo(() => {
    let list = leagues;
    if (typeFilter === "other") {
      list = list.filter((league) => league.leagueType == null);
    } else if (typeFilter !== "all") {
      list = list.filter((league) => league.leagueType === typeFilter);
    }

    return [...list].sort((a, b) => compareLeagues(a, b, sort));
  }, [leagues, typeFilter, sort]);

  if (leagues.length === 0) {
    return (
      <div className="space-y-4">
        {notes.length > 0 ? (
          <ul className="space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--accent) bg-(--surface) px-4 py-3 text-sm text-(--text-secondary)">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
        <EmptyState
          title="No NFL leagues found"
          description="This user has no leagues for the current Sleeper NFL season (and no prior-season fallback)."
        />
      </div>
    );
  }

  const filtersActive = typeFilter !== "all";
  const leagueNoun = leagues.length === 1 ? "league" : "leagues";
  const status = filtersActive
    ? `${filtered.length} of ${leagues.length} ${leagueNoun}`
    : `${leagues.length} ${leagueNoun}`;

  return (
    <div className="space-y-4">
      {notes.length > 0 ? (
        <ul className="space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--accent) bg-(--surface) px-4 py-3 text-sm text-(--text-secondary)">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}

      <FilterBar
        status={status}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSort((prev) => (prev === "newest" ? "oldest" : "newest"))}
          >
            <ArrowDownUp aria-hidden className="size-4 text-(--text-secondary)" />
            <span className="sr-only">Sort: </span>
            {sort === "newest" ? "Newest first" : "Oldest first"}
          </Button>
        }
      >
        <ChipToggleGroup
          label="League type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={typeOptions}
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No leagues match"
          description="Try another league type, or clear the type filter."
          actionLabel="Show all types"
          onAction={() => setTypeFilter("all")}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((league) => (
            <LeagueDiscoveryCard key={league.leagueSeasonId} league={league} />
          ))}
        </div>
      )}
    </div>
  );
}
