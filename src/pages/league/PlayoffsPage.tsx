import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { PlayoffLeaderboardRow, SeasonsHubResponse } from "../../../shared/api/seasons";
import { MembershipSection } from "../../components/league/MembershipSection";
import { PlayoffHistoryCard } from "../../components/league/PlayoffHistoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { FilterBar } from "../../components/ui/FilterBar";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { WarningList } from "../../components/ui/WarningList";
import { fetchSeasonsHub, SeasonsApiError } from "../../lib/api/seasons";
import { countLabel } from "../../lib/format/count";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function PlayoffsPage() {
  const { leagueId = "" } = useParams();
  const { overview } = useLeagueOverview();
  const [data, setData] = useState<SeasonsHubResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const cards = useMemo(
    () => new Map((overview?.managers ?? []).map((manager) => [manager.managerId, manager])),
    [overview],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const hub = await fetchSeasonsHub(leagueId);
        if (!cancelled) setData(hub);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(
            err instanceof SeasonsApiError ? err.message : "Could not load playoff history.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (leagueId) void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId]);

  if (loading) return <LoadingState label="Loading playoff history" />;
  if (error) return <ErrorState title="Playoff history unavailable" message={error} />;
  if (!data) return null;

  const entries = data.playoffLeaderboard.map((row) => ({
    row,
    card: row.manager.managerId ? cards.get(row.manager.managerId) : undefined,
  }));
  const current = entries
    .filter((entry) => entry.card?.membershipStatus !== "former")
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  const alumni = entries
    .filter((entry) => entry.card?.membershipStatus === "former")
    .map((entry) => ({ ...entry, rank: undefined }));
  const grouped = cards.size > 0;
  const ungrouped = entries.map((entry, index) => ({ ...entry, rank: index + 1 }));

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Playoff history"
        description="Winners-bracket games only — consolation does not count."
      />

      {data.playoffLeaderboard.length === 0 ? (
        <EmptyState
          title="No playoff history"
          description="No playoff appearances were found in this league history."
        />
      ) : (
        <>
          <FilterBar status={countLabel(data.playoffLeaderboard.length, "manager")}>
            <p className="text-sm text-(--text-secondary)">
              Win% shown at {data.playoffSampleMinimum}+ games
            </p>
          </FilterBar>
          <WarningList warnings={data.warnings} />
          {grouped ? (
            <div className="space-y-8">
              <PlayoffList title="Current" entries={current} leagueId={leagueId} />
              <PlayoffList title="Alumni" entries={alumni} leagueId={leagueId} />
            </div>
          ) : (
            <PlayoffList entries={ungrouped} leagueId={leagueId} />
          )}
        </>
      )}
    </div>
  );
}

type RankedRow = {
  row: PlayoffLeaderboardRow;
  rank?: number;
  card: DirectoryManagerCard | undefined;
};

function PlayoffList({
  title,
  entries,
  leagueId,
}: {
  title?: string;
  entries: RankedRow[];
  leagueId: string;
}) {
  const list = (
    <ul className="flex flex-col gap-2">
      {entries.map((entry) => (
        <li key={entry.row.manager.managerId ?? `${entry.rank ?? title ?? "row"}`}>
          <PlayoffHistoryCard
            leagueId={leagueId}
            rank={entry.rank}
            row={entry.row}
            card={entry.card}
          />
        </li>
      ))}
    </ul>
  );
  if (!title) return list;
  return (
    <MembershipSection title={title} count={entries.length}>
      {list}
    </MembershipSection>
  );
}
