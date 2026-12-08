import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useParams } from "react-router";
import type {
  DraftsHubResponse,
  ManagerDraftHistoryDto,
} from "../../../shared/api/draft";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { includeInMemberDirectory } from "../../../shared/domain/membership";
import { FuturePickLineageSection } from "../../components/league/FuturePickLineageSection";
import { ManagerDraftHistoryCard } from "../../components/league/ManagerDraftHistoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { cn } from "../../lib/cn";
import { DraftApiError, fetchDraftsHub } from "../../lib/api/draft";
import { startPageRequest } from "../../lib/pageLoad";
import { pinFocusManager } from "../../lib/discovery/focusUser";
import { usePinnedUserIds } from "../../lib/discovery/usePinnedUserIds";
import { managerTitle } from "../../lib/format/managerIdentity";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function DraftPage() {
  const { leagueId = "" } = useParams();
  const { overview } = useLeagueOverview();
  const [data, setData] = useState<DraftsHubResponse | null>(null);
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
        const hub = await fetchDraftsHub(leagueId);
        if (!cancelled) setData(hub);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof DraftApiError ? err.message : "Could not load drafts.");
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

  if (loading) return <LoadingState label="Loading draft history" />;
  if (error) return <ErrorState title="Draft history unavailable" message={error} />;
  if (!data) return null;

  const isDynasty = data.league.leagueType === "Dynasty";

  return (
    <div>
      <div className="space-y-8">
        <WarningList warnings={data.warnings} />
        <ManagerLoyaltyLists
          data={data}
          leagueId={leagueId}
          cards={cards}
          dynasty={isDynasty}
        />
      </div>
      {isDynasty ? (
        <FuturePickLineageSection leagueId={leagueId} rows={data.futurePickLineage} />
      ) : null}
    </div>
  );
}

type LoyaltyRow = ManagerDraftHistoryDto & { managerId: string };

function ManagerLoyaltyLists({
  data,
  leagueId,
  cards,
  dynasty,
}: {
  data: DraftsHubResponse;
  leagueId: string;
  cards: Map<string, DirectoryManagerCard>;
  dynasty: boolean;
}) {
  const [showAlumni, setShowAlumni] = useState(false);
  const pinnedUserIds = usePinnedUserIds();

  const listed = useMemo((): LoyaltyRow[] => {
    return data.managerDraftHistory
      .filter((row) => includeDraftRow(row, cards))
      .map((row) => ({ ...row, managerId: row.manager.managerId ?? "" }));
  }, [data.managerDraftHistory, cards]);

  const current = useMemo(
    () =>
      pinFocusManager(
        listed.filter((row) => row.membershipStatus === "current"),
        pinnedUserIds,
      ),
    [listed, pinnedUserIds],
  );

  const alumni = useMemo(
    () =>
      pinFocusManager(
        listed.filter((row) => row.membershipStatus !== "current"),
        pinnedUserIds,
      ),
    [listed, pinnedUserIds],
  );

  if (listed.length === 0) {
    return (
      <EmptyState
        title="No managers found"
        description="No league managers were resolved for this history."
      />
    );
  }

  return (
    <div>
      {current.length === 0 ? (
        <EmptyState
          title="No current members"
          description="No current managers have draft history in this league."
        />
      ) : (
        <LoyaltyRowList
          rows={current}
          leagueId={leagueId}
          cards={cards}
          dynasty={dynasty}
        />
      )}
      <AlumniLoyaltyList
        rows={alumni}
        leagueId={leagueId}
        cards={cards}
        dynasty={dynasty}
        open={showAlumni}
        onToggle={() => setShowAlumni((value) => !value)}
      />
    </div>
  );
}

function LoyaltyRowList({
  rows,
  leagueId,
  cards,
  dynasty,
}: {
  rows: LoyaltyRow[];
  leagueId: string;
  cards: Map<string, DirectoryManagerCard>;
  dynasty: boolean;
}) {
  if (rows.length === 0) return null;

  return (
    <ul>
      {rows.map((row, index) => (
        <li key={row.managerId || managerTitle(row.manager)}>
          <ManagerDraftHistoryCard
            leagueId={leagueId}
            row={row}
            card={row.managerId ? cards.get(row.managerId) : undefined}
            dynasty={dynasty}
            first={index === 0}
            last={index === rows.length - 1}
          />
        </li>
      ))}
    </ul>
  );
}

function AlumniLoyaltyList({
  rows,
  leagueId,
  cards,
  dynasty,
  open,
  onToggle,
}: {
  rows: LoyaltyRow[];
  leagueId: string;
  cards: Map<string, DirectoryManagerCard>;
  dynasty: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  if (rows.length === 0) return null;

  return (
    <section className="mt-7 space-y-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="font-display flex min-h-10 w-full items-center justify-between gap-2 text-left text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)"
      >
        <span>Alumni ({rows.length})</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-(--text-secondary) transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <LoyaltyRowList rows={rows} leagueId={leagueId} cards={cards} dynasty={dynasty} />
      ) : null}
    </section>
  );
}

function includeDraftRow(
  row: ManagerDraftHistoryDto,
  cards: Map<string, DirectoryManagerCard>,
): boolean {
  const id = row.manager.managerId;
  const card = id ? cards.get(id) : undefined;
  if (card) {
    return includeInMemberDirectory({
      membershipStatus: card.membershipStatus,
      primarySeasons: card.seasons,
    });
  }
  return row.membershipStatus !== "former" || row.seasonsInLeague > 0;
}
