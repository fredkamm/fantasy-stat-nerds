import type { RivalryPreview } from "../../../shared/api/overview";
import { managerLabel } from "../../lib/format/managerLabel";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";

export function TopRivalries({
  rivalries,
  onSelect,
}: {
  rivalries: RivalryPreview[];
  onSelect: (managerAId: string, managerBId: string) => void;
}) {
  if (rivalries.length === 0) {
    return (
      <EmptyState
        title="No rivalries yet"
        description="Need a few games between the same two managers first."
      />
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {rivalries.map((rivalry) => {
        const totalDecided = rivalry.winsForA + rivalry.winsForB;
        const shareA =
          totalDecided > 0 ? Math.round((rivalry.winsForA / totalDecided) * 100) : 50;
        const nameA = managerLabel({
          displayName: rivalry.displayNameA,
          managerId: rivalry.managerAId,
        });
        const nameB = managerLabel({
          displayName: rivalry.displayNameB,
          managerId: rivalry.managerBId,
        });

        return (
          <li key={`${rivalry.managerAId}-${rivalry.managerBId}`}>
            <Card className="transition hover:border-(--accent) hover:shadow-glow sm:p-5">
              <button
                type="button"
                className="flex w-full flex-col gap-3 text-left"
                onClick={() => onSelect(rivalry.managerAId, rivalry.managerBId)}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-display min-w-0 text-lg font-semibold text-(--text-primary)">
                    {nameA} <span className="text-(--text-secondary)">vs</span> {nameB}
                  </p>
                  <Badge tone="accent">{rivalry.games} games</Badge>
                </div>
                <p className="font-display text-2xl font-semibold tabular-nums text-(--text-primary)">
                  {rivalry.winsForA}-{rivalry.winsForB}
                  {rivalry.ties > 0 ? `-${rivalry.ties}` : ""}
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-elevated)">
                  <div
                    className="h-full rounded-full bg-(--accent)"
                    style={{ width: `${shareA}%` }}
                  />
                </div>
              </button>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
