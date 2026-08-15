import { PenLine } from "lucide-react";
import { Link } from "react-router";
import type { MostRosteredPlayer } from "../../../shared/api/managerProfile";
import { countLabel } from "../../lib/format/count";
import { Badge } from "../ui/Badge";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";

export function ManagerDraftCard({
  leagueId,
  mostRosteredPlayers,
  open,
  onToggle,
}: {
  leagueId: string;
  mostRosteredPlayers: MostRosteredPlayer[];
  open: boolean;
  onToggle: () => void;
}) {
  const top = mostRosteredPlayers[0];
  const preview = top
    ? `${top.fullName ?? `Player ${top.playerId}`} · ${countLabel(top.seasonCount, "season")}`
    : "No roster history yet.";

  return (
    <CollapsibleCard
      id="draft"
      title="Draft"
      icon={PenLine}
      iconTone="success"
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      <div className="space-y-4 pt-4">
        {mostRosteredPlayers.length === 0 ? (
          <EmptyState
            title="No roster history"
            description="Need season roster snapshots before most-rostered players show up."
          />
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              Most rostered
            </p>
            <p className="text-xs text-(--text-secondary)">
              Counted from season roster snapshots.
            </p>
            <ol className="divide-y divide-(--border)">
              {mostRosteredPlayers.map((player, index) => (
                <li
                  key={player.playerId}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-(--text-primary)">
                      <span className="mr-2 text-(--text-secondary)">#{index + 1}</span>
                      {player.fullName ?? `Player ${player.playerId}`}
                    </p>
                    <p className="text-xs text-(--text-secondary)">
                      {[player.position, player.team].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                  <Badge tone="accent">{countLabel(player.seasonCount, "season")}</Badge>
                </li>
              ))}
            </ol>
          </div>
        )}
        <Link
          to={`/leagues/${leagueId}/draft`}
          className="min-h-touch inline-flex items-center gap-1.5 text-sm font-semibold"
        >
          League drafts
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </CollapsibleCard>
  );
}
