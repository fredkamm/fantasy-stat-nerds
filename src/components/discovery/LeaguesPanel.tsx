import { ArrowDownUp } from "lucide-react";
import { useContext, useState } from "react";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { AuthContext } from "../../lib/auth/authContextObject";
import { SignInPrompt } from "../account/SignInPrompt";
import { Button } from "../ui/Button";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";
import { FilterBar } from "../ui/FilterBar";
import {
  filterLeagues,
  LeagueNotes,
  leagueTypeOptions,
  nextSort,
  NoNflLeagues,
  PUBLIC_LEAGUE_CLEAR,
  PUBLIC_LEAGUE_PEEK,
  SORT_LABEL,
  type LeagueSort,
  type LeagueTypeFilter,
} from "./discoveryList";
import { LeagueDiscoveryCard } from "./LeagueDiscoveryCard";

type LeaguesPanelProps = {
  leagues: DiscoveryLeagueCard[];
  notes: string[];
};

export function LeaguesPanel({ leagues, notes }: LeaguesPanelProps) {
  const auth = useContext(AuthContext);
  const signedIn = auth?.status === "signedIn";
  const [typeFilter, setTypeFilter] = useState<LeagueTypeFilter>("all");
  const [sort, setSort] = useState<LeagueSort>("sleeper");
  const typeOptions = leagueTypeOptions(leagues);
  const filtered = filterLeagues(leagues, typeFilter, sort);

  if (leagues.length === 0) {
    return (
      <div className="space-y-4">
        <LeagueNotes notes={notes} />
        <NoNflLeagues />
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
