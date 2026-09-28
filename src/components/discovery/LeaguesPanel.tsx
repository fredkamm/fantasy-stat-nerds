import { ArrowDownUp } from "lucide-react";
import { useContext, useMemo, useState } from "react";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { AuthContext } from "../../lib/auth/authContextObject";
import { SignInPrompt } from "../account/SignInPrompt";
import { Button } from "../ui/Button";
import { ChipToggleGroup, type ChipOption } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";
import { FilterBar } from "../ui/FilterBar";
import { LeagueDiscoveryCard } from "./LeagueDiscoveryCard";

type LeagueTypeFilter = "all" | "Dynasty" | "Keeper" | "Redraft" | "other";
type LeagueSort = "sleeper" | "oldest" | "newest";

const SORT_LABEL: Record<LeagueSort, string> = {
  sleeper: "Sort: Sleeper order",
  oldest: "Sort: Oldest first",
  newest: "Sort: Newest first",
};

function nextSort(sort: LeagueSort): LeagueSort {
  if (sort === "sleeper") return "oldest";
  if (sort === "oldest") return "newest";
  return "sleeper";
}

const TYPE_ORDER: Array<"Dynasty" | "Keeper" | "Redraft"> = [
  "Dynasty",
  "Keeper",
  "Redraft",
];

type LeaguesPanelProps = {
  leagues: DiscoveryLeagueCard[];
  notes: string[];
};

/** Clear leagues above the sign-in card, then two faded rows behind it. */
const PUBLIC_LEAGUE_CLEAR = 3;
const PUBLIC_LEAGUE_PEEK = 2;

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

function LeagueNotes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--accent) bg-(--surface) px-4 py-3 text-sm text-(--text-secondary)">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

function compareLeagues(
  a: DiscoveryLeagueCard,
  b: DiscoveryLeagueCard,
  sort: LeagueSort,
): number {
  if (sort === "sleeper") {
    const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
    const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;
    return (a.name ?? "").localeCompare(b.name ?? "");
  }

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
  const auth = useContext(AuthContext);
  const signedIn = auth?.status === "signedIn";
  const [typeFilter, setTypeFilter] = useState<LeagueTypeFilter>("all");
  const [sort, setSort] = useState<LeagueSort>("sleeper");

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
        <LeagueNotes notes={notes} />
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
    : undefined;

  return (
    <div className="space-y-4">
      <LeagueNotes notes={notes} />

      <FilterBar
        status={status}
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="min-h-touch w-11 shrink-0 px-0"
            aria-label={SORT_LABEL[sort]}
            onClick={() => setSort((prev) => nextSort(prev))}
          >
            <ArrowDownUp aria-hidden className="size-4 text-(--text-secondary)" />
          </Button>
        }
      >
        <ChipToggleGroup
          label="League type"
          variant="pills"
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
        <LeagueList
          leagues={
            signedIn
              ? filtered
              : filtered.slice(0, PUBLIC_LEAGUE_CLEAR + PUBLIC_LEAGUE_PEEK)
          }
          peek={!signedIn && filtered.length > PUBLIC_LEAGUE_CLEAR}
          showSignIn={
            !signedIn &&
            auth?.status !== "loading" &&
            filtered.length > PUBLIC_LEAGUE_CLEAR
          }
        />
      )}
    </div>
  );
}

function LeagueList({
  leagues,
  peek,
  showSignIn,
}: {
  leagues: DiscoveryLeagueCard[];
  peek: boolean;
  showSignIn: boolean;
}) {
  const clear = peek ? leagues.slice(0, PUBLIC_LEAGUE_CLEAR) : leagues;
  const faded = peek ? leagues.slice(PUBLIC_LEAGUE_CLEAR) : [];

  return (
    <div className="space-y-3">
      {clear.map((league) => (
        <LeagueDiscoveryCard key={league.leagueSeasonId} league={league} />
      ))}
      {faded.length > 0 ? (
        <div className="relative">
          <div
            inert
            aria-hidden="true"
            className="pointer-events-none space-y-3 opacity-45 select-none"
          >
            {faded.map((league) => (
              <LeagueDiscoveryCard key={league.leagueSeasonId} league={league} />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-transparent via-(--background)/55 to-(--background)" />
          {showSignIn ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center px-4">
              <SignInPrompt embedded />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
