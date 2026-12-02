import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type {
  PlayoffLeaderboardRow,
  SeasonsHubResponse,
} from "../../../shared/api/seasons";
import { MembershipSection } from "../../components/league/MembershipSection";
import { PlayoffHistoryCard } from "../../components/league/PlayoffHistoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { fetchSeasonsHub, SeasonsApiError } from "../../lib/api/seasons";
import { startPageRequest } from "../../lib/pageLoad";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function PlayoffsPage() {
  const { leagueId = "" } = useParams();
  const { overview } = useLeagueOverview();
  const [data, setData] = useState<SeasonsHubResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const cards = useMemo(
    () =>
      new Map((overview?.managers ?? []).map((manager) => [manager.managerId, manager])),
    [overview],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const finish = startPageRequest();
      setLoading(true);
      setError(null);
      try {
        const hub = await fetchSeasonsHub(leagueId);
        if (!cancelled) setData(hub);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(
            err instanceof SeasonsApiError
              ? err.message
              : "Could not load playoff history.",
          );
        }
      } finally {
        finish();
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
  const leadPct = leadingWinPct(entries.map((entry) => entry.row));
  const current = entries
    .filter((entry) => entry.card?.membershipStatus !== "former")
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  const alumni = entries
    .filter((entry) => entry.card?.membershipStatus === "former")
    .map((entry) => ({ ...entry, rank: undefined }));
  const grouped = cards.size > 0;
  const ungrouped = entries.map((entry, index) => ({ ...entry, rank: index + 1 }));

  return (
    <div>
      {data.playoffLeaderboard.length === 0 ? (
        <EmptyState
          title="No playoff history"
          description="No playoff appearances were found in this league history."
        />
      ) : (
        <>
          {data.warnings.length > 0 ? (
            <div className="mb-6">
              <WarningList warnings={data.warnings} />
            </div>
          ) : null}
          {grouped ? (
            <>
              <PlayoffList
                title="Current"
                entries={current}
                leagueId={leagueId}
                leadPct={leadPct}
              />
              <AlumniPlayoffList entries={alumni} leagueId={leagueId} leadPct={leadPct} />
            </>
          ) : (
            <PlayoffRowList entries={ungrouped} leagueId={leagueId} leadPct={leadPct} />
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

function leadingWinPct(rows: PlayoffLeaderboardRow[]): number | null {
  let best: number | null = null;
  for (const row of rows) {
    const pct = row.playoffWinningPercentage;
    if (pct == null) continue;
    if (best == null || pct > best) best = pct;
  }
  return best;
}

function isWinPctLeader(row: PlayoffLeaderboardRow, leadPct: number | null): boolean {
  return leadPct != null && row.playoffWinningPercentage === leadPct;
}

function PlayoffRowList({
  entries,
  leagueId,
  leadPct,
}: {
  entries: RankedRow[];
  leagueId: string;
  leadPct: number | null;
}) {
  if (entries.length === 0) return null;

  return (
    <ul>
      {entries.map((entry, index) => (
        <li key={entry.row.manager.managerId ?? `rank-${entry.rank ?? index}`}>
          <PlayoffHistoryCard
            leagueId={leagueId}
            rank={entry.rank}
            row={entry.row}
            card={entry.card}
            first={index === 0}
            lead={isWinPctLeader(entry.row, leadPct)}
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
  leadPct,
}: {
  title: string;
  entries: RankedRow[];
  leagueId: string;
  leadPct: number | null;
}) {
  return (
    <MembershipSection title={title} count={entries.length}>
      <PlayoffRowList entries={entries} leagueId={leagueId} leadPct={leadPct} />
    </MembershipSection>
  );
}

function AlumniPlayoffList({
  entries,
  leagueId,
  leadPct,
}: {
  entries: RankedRow[];
  leagueId: string;
  leadPct: number | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = Math.ceil(entries.length / 2);
  const shown = expanded ? entries : entries.slice(0, visible);
  const canToggle = entries.length > visible;

  return (
    <MembershipSection title="Alumni" count={entries.length}>
      <PlayoffRowList entries={shown} leagueId={leagueId} leadPct={leadPct} />
      {canToggle ? (
        <button
          type="button"
          className="mt-4 text-[15px] font-semibold text-(--accent)"
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? "Show less" : `Show all ${entries.length}`}
        </button>
      ) : null}
    </MembershipSection>
  );
}
