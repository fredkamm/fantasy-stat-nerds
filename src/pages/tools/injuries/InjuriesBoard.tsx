import { useState, type ReactNode } from "react";
import type {
  InjuryAction,
  InjuryActionKind,
  InjuryLeague,
  InjuryPlayer,
  InjuriesResponse,
} from "../../../../shared/api/injuries";
import { Badge, type BadgeTone } from "../../../components/ui/Badge";
import { LeaguePicker } from "../../../components/tools/LeaguePicker";
import { PlayerName, PlayerRow } from "../../../components/tools/PlayerRow";
import { ToolLeagueCard } from "../../../components/tools/ToolLeagueCard";
import {
  AllSetMark,
  AttentionCount,
  CheckedHero,
  SideStatus,
  ToolEmpty,
  WeekLabel,
} from "../../../components/tools/ToolStatus";
import { formatKickoff } from "../../../lib/format/kickoff";
import { cn } from "../../../lib/cn";

const TAG: Record<InjuryActionKind, { label: string; tone: BadgeTone }> = {
  move_off_ir: { label: "Move out", tone: "warning" },
  move_to_ir: { label: "Move to IR", tone: "accent" },
  bench: { label: "Bench him", tone: "danger" },
  watch: { label: "Review", tone: "warning" },
};

function attentionCount(league: InjuryLeague): number {
  return league.actions.filter((action) => action.action !== "watch").length;
}

function watchCount(league: InjuryLeague): number {
  return league.actions.filter((action) => action.action === "watch").length;
}

function playerMeta(player: InjuryPlayer): string {
  return [player.position, player.team].filter(Boolean).join(" · ");
}

function irFull(league: InjuryLeague): boolean {
  return league.ir.slots > 0 && league.ir.used >= league.ir.slots;
}

function StatusMark({ league }: { league: InjuryLeague }) {
  if (league.status === "needs_attention") {
    return <AttentionCount count={attentionCount(league)} />;
  }
  if (league.status === "watch") {
    return <SideStatus label={`${watchCount(league)} to watch`} />;
  }
  if (league.status === "all_set") {
    return <AllSetMark />;
  }
  return null;
}

function IrNote({ league }: { league: InjuryLeague }) {
  if (!irFull(league)) return null;
  const over = league.ir.used > league.ir.slots;
  return (
    <p
      className={cn(
        "px-4 py-3 text-sm",
        over ? "bg-(--warning-soft) text-(--warning)" : "text-(--text-secondary)",
      )}
    >
      IR is full:{" "}
      <span className="font-semibold text-(--text-primary)">
        {league.ir.used} of {league.ir.slots} slots used.
      </span>
      {over ? " Sleeper won't let you make moves until one comes off." : null}
    </p>
  );
}

function ActionTag({ action, full }: { action: InjuryActionKind; full: boolean }) {
  const tag = TAG[action];
  const tone = action === "move_to_ir" && full ? "neutral" : tag.tone;
  return <Badge tone={tone}>{tag.label}</Badge>;
}

function ActionRow({ action, full }: { action: InjuryAction; full: boolean }) {
  return (
    <PlayerRow
      variant="injury"
      playerId={action.playerId}
      position={action.position}
      team={action.team}
      name={action.name}
      meta={playerMeta(action)}
      detail={action.reason}
      trailing={<ActionTag action={action.action} full={full} />}
    />
  );
}

function OnIrList({ players }: { players: InjuryPlayer[] }) {
  const [open, setOpen] = useState(false);
  if (players.length === 0) return null;
  const label =
    players.length === 1
      ? "1 player already on IR"
      : `${players.length} players already on IR`;
  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-(--text-secondary)">{label}</p>
        <button
          type="button"
          className="text-sm font-semibold text-(--accent)"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide" : "Show"}
        </button>
      </div>
      {open ? (
        <ul className="mt-3 space-y-3">
          {players.map((player) => (
            <li key={player.playerId}>
              <PlayerName name={player.name} meta={playerMeta(player)} variant="title" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function clearCopy(league: InjuryLeague): string {
  if (league.ir.slots === 0) return "Nothing to change in this league.";
  return `Nothing to change in this league. IR has ${league.ir.used} of ${league.ir.slots} slots used.`;
}

function LeagueCard({ league }: { league: InjuryLeague }) {
  const full = irFull(league);
  return (
    <ToolLeagueCard leagueId={league.leagueId} missing={league.status === "no_roster"}>
      <IrNote league={league} />
      {league.actions.length === 0 ? (
        <p className="px-4 py-4 text-sm text-(--text-secondary)">{clearCopy(league)}</p>
      ) : (
        league.actions.map((action) => (
          <ActionRow
            key={`${action.action}-${action.playerId}`}
            action={action}
            full={full}
          />
        ))
      )}
      <OnIrList players={league.onIr} />
    </ToolLeagueCard>
  );
}

export function InjuriesBoard({
  data,
  onSelect,
}: {
  data: InjuriesResponse;
  onSelect?: (leagueId: string) => void;
}) {
  const checked = data.leagues.filter((league) => league.status !== "no_roster");
  const needs = data.leagues.filter((league) => league.status === "needs_attention");

  if (data.week == null) {
    return (
      <ToolEmpty
        title="No games this week"
        detail="Injury checks start again when the NFL season does."
      />
    );
  }
  if (data.leagues.length === 0) {
    return (
      <ToolEmpty
        title="No leagues to check"
        detail="Injury checks your Sleeper leagues that aren't best ball."
      />
    );
  }

  const attention = needs.length;
  const checkedAt = formatKickoff(data.checkedAt) ?? "";
  let summary: ReactNode;
  if (attention > 0) {
    const headline =
      attention === 1
        ? `1 of ${checked.length} leagues has injury moves`
        : `${attention} of ${checked.length} leagues have injury moves`;
    summary = (
      <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
        {headline}
      </h1>
    );
  } else {
    summary = (
      <>
        <CheckedHero />
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          No injury moves needed
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">
          {checked.length} leagues checked {checkedAt}.
        </p>
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <WeekLabel week={data.week} />
        {summary}
      </div>
      <LeaguePicker
        leagues={data.leagues}
        groups={[
          { status: "needs_attention", title: "Needs attention" },
          { status: "watch", title: "To watch" },
          { status: "all_set", title: "All set" },
          { status: "no_roster", title: "Couldn't check" },
        ]}
        priority={["needs_attention", "watch"]}
        mark={(league) => <StatusMark league={league} />}
        onSelect={onSelect}
      >
        {(league) => <LeagueCard league={league} />}
      </LeaguePicker>
    </div>
  );
}
