import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useParams } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type {
  PlayoffLeaderboardRow,
  SeasonsHubResponse,
} from "../../../shared/api/seasons";
import { cn } from "../../lib/cn";
import { MembershipSection } from "../../components/league/MembershipSection";
import { PlayoffHistoryCard } from "../../components/league/PlayoffHistoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { fetchSeasonsHub, SeasonsApiError } from "../../lib/api/seasons";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function PlayoffsPage() {
  const { leagueId = "" } = useParams();
  const { overview } = useLeagueOverview();
  const [data, setData] = useState<SeasonsHubResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAlumni, setShowAlumni] = useState(false);

  const cards = useMemo(
    () =>
      new Map((overview?.managers ?? []).map((manager) => [manager.managerId, manager])),
    [overview],
  );

  useEffect(() => {
    if (!leagueId) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const hub = await fetchSeasonsHub(leagueId, signal);
        if (cancelled || signal.aborted) return;
        setData(hub);
      } catch (err) {
        if (cancelled || isPageAbort(err) || signal.aborted) return;
        setData(null);
        setError(
          err instanceof SeasonsApiError
            ? err.message
            : "Could not load playoff history.",
        );
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
      request.abort();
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
      {data.playoffLeaderboard.length === 0 ? (
        <EmptyState
          title="No playoff history"
          description="No playoff appearances were found in this league history."
        />
      ) : (
        <>
          <WarningList warnings={data.warnings} />
          {grouped ? (
            <div className="space-y-6">
              <PlayoffList title="Current" entries={current} leagueId={leagueId} />
              <AlumniPlayoffList
                entries={alumni}
                leagueId={leagueId}
                open={showAlumni}
                onToggle={() => setShowAlumni((value) => !value)}
              />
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

function PlayoffRowList({
  entries,
  leagueId,
  title,
}: {
  entries: RankedRow[];
  leagueId: string;
  title?: string;
}) {
  if (entries.length === 0) return null;

  return (
    <ul className="shadow-soft divide-y divide-(--border) overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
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
}

function PlayoffList({
  title,
  entries,
  leagueId,
}: {
  title?: string;
  entries: RankedRow[];
  leagueId: string;
}) {
  const list = <PlayoffRowList entries={entries} leagueId={leagueId} title={title} />;
  if (!title) return list;
  return (
    <MembershipSection title={title} count={entries.length}>
      {list}
    </MembershipSection>
  );
}

function AlumniPlayoffList({
  entries,
  leagueId,
  open,
  onToggle,
}: {
  entries: RankedRow[];
  leagueId: string;
  open: boolean;
  onToggle: () => void;
}) {
  if (entries.length === 0) return null;

  return (
    <section className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-(--text-primary) transition hover:text-(--accent)"
      >
        <span>Alumni ({entries.length})</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-(--text-secondary) transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <PlayoffRowList entries={entries} leagueId={leagueId} title="Alumni" />
      ) : null}
    </section>
  );
}
