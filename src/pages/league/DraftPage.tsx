import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import type { DraftsHubResponse, ManagerDraftHistoryDto } from "../../../shared/api/draft";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { includeInMemberDirectory } from "../../../shared/domain/membership";
import { FuturePickLineageSection } from "../../components/league/FuturePickLineageSection";
import { ManagerDraftHistoryCard } from "../../components/league/ManagerDraftHistoryCard";
import { MembershipSection } from "../../components/league/MembershipSection";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { DraftApiError, fetchDraftsHub } from "../../lib/api/draft";
import { pinFocusManager, readFocusUserId } from "../../lib/discovery/focusUser";
import { managerLabel } from "../../lib/format/managerLabel";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function DraftPage() {
  const { leagueId = "" } = useParams();
  const { overview } = useLeagueOverview();
  const [data, setData] = useState<DraftsHubResponse | null>(null);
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
        const hub = await fetchDraftsHub(leagueId);
        if (!cancelled) setData(hub);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof DraftApiError ? err.message : "Could not load drafts.");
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

  if (loading) return <LoadingState label="Loading draft history" />;
  if (error) return <ErrorState title="Draft history unavailable" message={error} />;
  if (!data) return null;

  const isDynasty = data.league.leagueType === "Dynasty";

  return (
    <div className="space-y-8">
      <WarningList warnings={data.warnings} />
      {isDynasty ? (
        <FuturePickLineageSection leagueId={leagueId} rows={data.futurePickLineage} />
      ) : (
        <ManagerDraftLists data={data} leagueId={leagueId} cards={cards} />
      )}
    </div>
  );
}

function ManagerDraftLists({
  data,
  leagueId,
  cards,
}: {
  data: DraftsHubResponse;
  leagueId: string;
  cards: Map<string, DirectoryManagerCard>;
}) {
  const listed = data.managerDraftHistory.filter((row) => includeDraftRow(row, cards));
  const withIds = listed.map((row) => ({ ...row, managerId: row.manager.managerId ?? "" }));
  const focusUserId = readFocusUserId();
  const current = pinFocusManager(
    withIds.filter((row) => row.membershipStatus === "current"),
    focusUserId,
  );
  const alumni = pinFocusManager(
    withIds.filter((row) => row.membershipStatus !== "current"),
    focusUserId,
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
    <div className="space-y-8">
      <DraftGroup title="Current" rows={current} leagueId={leagueId} cards={cards} />
      <DraftGroup title="Alumni" rows={alumni} leagueId={leagueId} cards={cards} />
    </div>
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

function DraftGroup({
  title,
  rows,
  leagueId,
  cards,
}: {
  title: string;
  rows: ManagerDraftHistoryDto[];
  leagueId: string;
  cards: Map<string, DirectoryManagerCard>;
}) {
  return (
    <MembershipSection
      title={title}
      count={rows.length}
      empty={title === "Current" ? "No current members." : "No alumni."}
    >
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.manager.managerId ?? managerLabel(row.manager)}>
            <ManagerDraftHistoryCard
              leagueId={leagueId}
              row={row}
              card={row.manager.managerId ? cards.get(row.manager.managerId) : undefined}
            />
          </li>
        ))}
      </ul>
    </MembershipSection>
  );
}
