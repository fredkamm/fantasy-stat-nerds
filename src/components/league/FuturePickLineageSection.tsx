import { Link } from "react-router";
import type { DraftManagerRef, PickLineageDto } from "../../../shared/api/draft";
import { FUTURE_PICK_LINEAGE_ENABLED } from "../../../shared/api/draft";
import { managerLabel } from "../../lib/format/managerLabel";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { SectionHeader } from "../ui/SectionHeader";

export function FuturePickLineageSection({
  leagueId,
  rows,
}: {
  leagueId: string;
  rows: PickLineageDto[];
}) {
  if (!FUTURE_PICK_LINEAGE_ENABLED) {
    return (
      <section className="mt-8 border-t border-[#243141] pt-6">
        <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] text-(--text-primary)">
          Future pick lineage
        </h2>
        <p className="mt-2 text-sm text-(--text-secondary)">Coming soon.</p>
      </section>
    );
  }

  return (
    <section>
      <SectionHeader
        title="Future pick lineage"
        description="Traded-pick chains that have not yet produced a selected player. Unresolved hops are labeled — never invented."
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No future pick movement"
          description="No unused traded picks were found for this league history."
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <LineageCard
              key={`${row.season}-${row.round}-${row.originalFranchise.rosterSlotId}`}
              leagueId={leagueId}
              row={row}
            />
          ))}
        </ul>
      )}
    </section>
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

function LineageCard({ leagueId, row }: { leagueId: string; row: PickLineageDto }) {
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
          Selected {row.selectedPlayer.fullName || row.selectedPlayer.playerId}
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
