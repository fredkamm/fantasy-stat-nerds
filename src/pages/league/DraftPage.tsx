import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type {
  DraftManagerRef,
  DraftsHubResponse,
  ManagerDraftHistoryDto,
  PickLineageDto,
} from "../../../shared/api/draft";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { PageHeader } from "../../components/ui/PageHeader";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { DraftApiError, fetchDraftsHub } from "../../lib/api/draft";

function managerLabel(ref: DraftManagerRef): string {
  return (
    ref.displayName ||
    ref.username ||
    ref.teamName ||
    (ref.rosterSlotId != null ? `Roster ${ref.rosterSlotId}` : null) ||
    ref.managerId ||
    "Unknown"
  );
}

function ManagerLink({
  leagueId,
  manager,
}: {
  leagueId: string;
  manager: DraftManagerRef;
}) {
  const label = managerLabel(manager);
  if (!manager.managerId) return <span>{label}</span>;
  return <Link to={`/leagues/${leagueId}/managers/${manager.managerId}`}>{label}</Link>;
}

function mostDraftedLabel(row: ManagerDraftHistoryDto): string {
  const top = row.mostFrequentlyDraftedPlayers[0];
  if (!top) return "—";
  return `${top.fullName ?? top.playerId} (${top.timesDrafted})`;
}

function ManagerDraftTable({
  leagueId,
  rows,
}: {
  leagueId: string;
  rows: ManagerDraftHistoryDto[];
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-(--text-secondary)">No managers in this group.</p>;
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-(--border) md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-(--border) text-(--text-secondary)">
            <tr>
              <th className="px-3 py-2">Manager</th>
              <th className="px-3 py-2">Most drafted</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.manager.managerId ?? managerLabel(row.manager)}
                className="border-b border-(--border)"
              >
                <td className="px-3 py-2 font-medium">
                  <ManagerLink leagueId={leagueId} manager={row.manager} />
                </td>
                <td className="px-3 py-2">{mostDraftedLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li
            key={row.manager.managerId ?? managerLabel(row.manager)}
            className="rounded-lg border border-(--border) bg-(--surface) p-4"
          >
            <p className="font-medium">
              <ManagerLink leagueId={leagueId} manager={row.manager} />
            </p>
            {row.mostFrequentlyDraftedPlayers[0] ? (
              <p className="mt-1 text-sm text-(--text-secondary)">
                Most drafted: {mostDraftedLabel(row)}
              </p>
            ) : (
              <p className="mt-1 text-sm text-(--text-secondary)">No draft picks found</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function LineageCard({
  leagueId,
  row,
}: {
  leagueId: string;
  row: PickLineageDto;
}) {
  return (
    <li className="rounded-lg border border-(--border) bg-(--surface) p-4 text-sm">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="font-medium text-(--text-primary)">
          {row.season} · Round {row.round}
        </span>
        {row.unresolved ? <Badge tone="warning">Unresolved</Badge> : null}
        {!row.unresolved && !row.selectedPlayer ? (
          <Badge tone="accent">Future pick</Badge>
        ) : null}
      </div>
      <p className="text-(--text-secondary)">
        Originally <ManagerLink leagueId={leagueId} manager={row.originalFranchise} />
      </p>
      {row.transfers.length > 0 ? (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-(--text-secondary)">
          {row.transfers.map((t, i) => (
            <li key={`${t.from.rosterSlotId}-${t.to.rosterSlotId}-${i}`}>
              <ManagerLink leagueId={leagueId} manager={t.from} />
              {" → "}
              <ManagerLink leagueId={leagueId} manager={t.to} />
            </li>
          ))}
        </ol>
      ) : null}
      {row.finalDraftingFranchise ? (
        <p className="mt-2 text-(--text-secondary)">
          Final drafting franchise:{" "}
          <ManagerLink leagueId={leagueId} manager={row.finalDraftingFranchise} />
        </p>
      ) : null}
      {row.selectedPlayer?.fullName || row.selectedPlayer?.playerId ? (
        <p className="mt-2 text-(--text-primary)">
          Selected{" "}
          {row.selectedPlayer.fullName || row.selectedPlayer.playerId}
          {row.selectedPlayer.position ? ` (${row.selectedPlayer.position})` : ""}
          {row.selectedPickNo != null ? ` · pick ${row.selectedPickNo}` : ""}
        </p>
      ) : null}
      {row.unresolved && row.unresolvedReason ? (
        <p className="mt-2 text-xs text-(--warning)">{row.unresolvedReason}</p>
      ) : null}
    </li>
  );
}

export function DraftPage() {
  const { leagueId = "" } = useParams();
  const [data, setData] = useState<DraftsHubResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAlumni, setShowAlumni] = useState(false);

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

  const current = data.managerDraftHistory.filter((row) => row.membershipStatus === "current");
  const alumni = data.managerDraftHistory.filter((row) => row.membershipStatus !== "current");

  return (
    <div className="space-y-10">
      <PageHeader
        title="Draft history"
        description="Manager draft aggregates and future pick lineage from Sleeper data for this league only."
      />

      <section className="space-y-6">
        <SectionHeader
          title="Manager draft history"
          description="Each manager’s most frequently drafted player in this league history."
        />

        {data.managerDraftHistory.length === 0 ? (
          <EmptyState
            title="No managers found"
            description="No league managers were resolved for this history."
          />
        ) : (
          <>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-(--text-secondary)">
                Current members ({current.length})
              </h3>
              <ManagerDraftTable leagueId={leagueId} rows={current} />
            </div>

            {alumni.length > 0 ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-(--text-secondary)">
                    Alumni ({alumni.length})
                  </h3>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowAlumni((open) => !open)}
                    aria-expanded={showAlumni}
                  >
                    {showAlumni ? "Hide alumni" : "Show alumni"}
                  </Button>
                </div>
                {showAlumni ? (
                  <ManagerDraftTable leagueId={leagueId} rows={alumni} />
                ) : (
                  <p className="text-sm text-(--text-secondary)">
                    Former managers are hidden. Show alumni to include them.
                  </p>
                )}
              </div>
            ) : null}
          </>
        )}
      </section>

      <section>
        <SectionHeader
          title="Future pick lineage"
          description="Traded-pick chains that have not yet produced a selected player. Unresolved hops are labeled — never invented."
        />
        {data.futurePickLineage.length === 0 ? (
          <EmptyState
            title="No future pick movement"
            description="No unused traded picks were found for this league history."
          />
        ) : (
          <ul className="space-y-3">
            {data.futurePickLineage.map((row) => (
              <LineageCard
                key={`${row.season}-${row.round}-${row.originalFranchise.rosterSlotId}`}
                leagueId={leagueId}
                row={row}
              />
            ))}
          </ul>
        )}
      </section>

      {data.warnings.length > 0 ? (
        <p className="text-xs text-(--text-secondary)">
          Notes: {data.warnings.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
