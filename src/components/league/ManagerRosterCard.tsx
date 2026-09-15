import type {
  ManagerCurrentRoster,
  ManagerRosterPlayer,
} from "../../../shared/api/managerProfile";
import { cn } from "../../lib/cn";
import { lastName } from "../../lib/format/playerName";
import { depthChartRows } from "../../../shared/sleeper/display";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";

export function ManagerRosterCard({
  currentRoster,
  isCurrent,
}: {
  currentRoster: ManagerCurrentRoster;
  isCurrent: boolean;
}) {
  return (
    <Card id="roster-panel" padded={false} className="overflow-hidden">
      <div className="px-4 py-3 sm:px-5">
        <h3 className="font-display text-base font-semibold text-(--text-primary)">
          Roster
        </h3>
      </div>

      <div className="border-t border-(--border) px-4 py-4 sm:px-5">
        {!isCurrent || currentRoster == null ? (
          <EmptyState
            title="No current roster"
            description="No roster is shown for alumni."
          />
        ) : currentRoster.players.length === 0 ? (
          <EmptyState
            title="Roster empty or unavailable"
            description="No players were present on the tip-season roster for this manager."
          />
        ) : (
          <DepthChart roster={currentRoster} />
        )}
      </div>
    </Card>
  );
}

function DepthChart({ roster }: { roster: NonNullable<ManagerCurrentRoster> }) {
  const rows = depthChartRows(roster.players, roster.positions);

  return (
    <div className="divide-y divide-(--border)">
      {rows.map((row) => (
        <div
          key={row.position}
          className="flex items-center gap-3 py-2 first:pt-0 last:pb-0"
        >
          <p className="w-9 shrink-0 text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            {positionLabel(row.position)}
          </p>
          {row.players.length === 0 ? (
            <p className="text-xs text-(--text-secondary)">—</p>
          ) : (
            <ul className="flex min-w-0 flex-1 scrollbar-none gap-1.5 overflow-x-auto">
              {row.players.map((player) => (
                <li key={player.playerId}>
                  <DepthCard player={player} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function DepthCard({ player }: { player: ManagerRosterPlayer }) {
  const name =
    lastName(player.fullName) ?? player.fullName ?? `Player ${player.playerId}`;
  const team = player.team?.trim() || null;
  const title = [player.fullName, team, player.slot === "starter" ? "starter" : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      title={title}
      className={cn(
        "flex shrink-0 items-baseline gap-1 rounded-md px-2 py-1",
        player.slot === "starter"
          ? "bg-(--accent-soft) text-(--text-primary)"
          : "bg-(--surface-elevated) text-(--text-primary)",
      )}
    >
      <span className="truncate text-sm font-medium">{name}</span>
      {team ? (
        <span className="text-[0.65rem] font-semibold tracking-wide text-(--text-secondary) uppercase">
          {team}
        </span>
      ) : null}
    </div>
  );
}

function positionLabel(position: string): string {
  if (position === "DEF") return "D/ST";
  if (position === "OTHER") return "Other";
  return position;
}
