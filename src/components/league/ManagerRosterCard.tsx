import { Shirt } from "lucide-react";
import type {
  ManagerCurrentRoster,
  ManagerTopPlayers,
  MostRosteredPlayer,
} from "../../../shared/api/managerProfile";
import { countLabel } from "../../lib/format/count";
import { Badge } from "../ui/Badge";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";

export function ManagerRosterCard({
  currentRoster,
  topPlayers,
  mostRosteredPlayers,
  isCurrent,
  open,
  onToggle,
}: {
  currentRoster: ManagerCurrentRoster;
  topPlayers: ManagerTopPlayers;
  mostRosteredPlayers: MostRosteredPlayer[];
  isCurrent: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <CollapsibleCard
      id="roster"
      title="Roster"
      icon={Shirt}
      iconTone="info"
      open={open}
      onToggle={onToggle}
      preview={<TopPlayersPreview topPlayers={topPlayers} isCurrent={isCurrent} />}
    >
      <div className="space-y-6 pt-4">
        {!isCurrent || currentRoster == null ? (
          <EmptyState
            title="No current roster"
            description="No roster is shown for alumni."
          />
        ) : (
          <>
            <TopPlayersBlock topPlayers={topPlayers} />
            <FullRoster roster={currentRoster} />
          </>
        )}
        {mostRosteredPlayers.length > 0 ? (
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
        ) : null}
      </div>
    </CollapsibleCard>
  );
}

function TopPlayersPreview({
  topPlayers,
  isCurrent,
}: {
  topPlayers: ManagerTopPlayers;
  isCurrent: boolean;
}) {
  if (!isCurrent) return "No roster is shown for alumni.";
  if (!topPlayers || topPlayers.players.length === 0) {
    return "No player points yet.";
  }
  return (
    <span className="block space-y-1">
      <span className="block text-xs">{pointsLabel(topPlayers)}</span>
      {topPlayers.players.map((player) => (
        <span key={player.playerId} className="flex justify-between gap-3">
          <span className="min-w-0 truncate">
            {player.slot} · {player.fullName ?? player.playerId}
          </span>
          <span className="shrink-0 font-mono tabular-nums">{player.points.toFixed(1)}</span>
        </span>
      ))}
    </span>
  );
}

function TopPlayersBlock({ topPlayers }: { topPlayers: ManagerTopPlayers }) {
  if (!topPlayers || topPlayers.players.length === 0) {
    return <p className="text-sm text-(--text-secondary)">No player points yet.</p>;
  }
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        Best 3
      </p>
      <p className="text-xs text-(--text-secondary)">{pointsLabel(topPlayers)}</p>
      <ul className="divide-y divide-(--border)">
        {topPlayers.players.map((player) => (
          <li key={player.playerId} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="font-medium text-(--text-primary)">
                {player.slot} · {player.fullName ?? `Player ${player.playerId}`}
              </p>
              <p className="text-xs text-(--text-secondary)">
                {[player.position, player.team].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
            <p className="shrink-0 font-mono text-sm tabular-nums text-(--text-primary)">
              {player.points.toFixed(1)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FullRoster({ roster }: { roster: NonNullable<ManagerCurrentRoster> }) {
  if (roster.players.length === 0) {
    return (
      <EmptyState
        title="Roster empty or unavailable"
        description="No players were present on the tip-season roster for this manager."
      />
    );
  }
  const starters = roster.players.filter((player) => player.slot === "starter");
  const rest = roster.players.filter((player) => player.slot !== "starter");
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        Full roster
      </p>
      <RosterGroup title="Starters" players={starters} />
      <RosterGroup title="Bench" players={rest} />
    </div>
  );
}

function RosterGroup({
  title,
  players,
}: {
  title: string;
  players: NonNullable<ManagerCurrentRoster>["players"];
}) {
  if (players.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs text-(--text-secondary)">{title}</p>
      <ul className="divide-y divide-(--border)">
        {players.map((player) => (
          <li key={player.playerId} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="font-medium text-(--text-primary)">
                {player.fullName ?? `Player ${player.playerId}`}
              </p>
              <p className="text-xs text-(--text-secondary)">
                {[player.position, player.team].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
            <Badge tone={player.slot === "starter" ? "accent" : "neutral"}>{player.slot}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function pointsLabel(topPlayers: NonNullable<ManagerTopPlayers>): string {
  return `${topPlayers.season ?? "Season"} points`;
}
