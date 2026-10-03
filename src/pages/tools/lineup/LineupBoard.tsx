import { useState, type ReactNode } from "react";
import { ArrowDownUp, CircleAlert } from "lucide-react";
import type {
  LineupGame,
  LineupIdea,
  LineupLeague,
  LineupPlayer,
  LineupProblem,
  LineupReason,
  LineupResponse,
  LineupTiming,
} from "../../../../shared/api/lineup";
import { LeaguePicker } from "../../../components/tools/LeaguePicker";
import { PlayerRow } from "../../../components/tools/PlayerRow";
import { ToolLeagueCard } from "../../../components/tools/ToolLeagueCard";
import {
  AllSetMark,
  AttentionCount,
  CheckedHero,
  SideStatus,
  ToolEmpty,
  WeekLabel,
} from "../../../components/tools/ToolStatus";
import { Badge, type BadgeTone } from "../../../components/ui/Badge";
import { formatKickoff } from "../../../lib/format/kickoff";
import { cn } from "../../../lib/cn";

const REASON_BADGE: Record<LineupReason, { label: string; tone: BadgeTone }> = {
  empty: { label: "Empty", tone: "neutral" },
  bye: { label: "Bye", tone: "neutral" },
  unknown_player: { label: "Unknown", tone: "neutral" },
  no_team: { label: "No team", tone: "neutral" },
  out: { label: "Out", tone: "danger" },
  ir: { label: "IR", tone: "danger" },
  pup: { label: "PUP", tone: "danger" },
  suspended: { label: "Susp", tone: "danger" },
  inactive: { label: "Inactive", tone: "danger" },
  dnr: { label: "DNR", tone: "danger" },
  covid: { label: "Inactive", tone: "danger" },
  doubtful: { label: "D", tone: "warning" },
  questionable: { label: "Q", tone: "warning" },
  upgrade: { label: "Upgrade", tone: "accent" },
};

function slotChip(slot: string): string {
  const key = slot.toUpperCase();
  if (key === "REC_FLEX") return "W/T";
  if (key === "WRRB_FLEX") return "W/R";
  if (key === "SUPER_FLEX") return "SF";
  return key;
}

function flexSentence(slot: string): string {
  const key = slot.toUpperCase();
  if (key === "REC_FLEX") return "W/T";
  if (key === "WRRB_FLEX") return "W/R";
  if (key === "SUPER_FLEX") return "Super Flex";
  return "FLEX";
}

function opponentLabel(game: LineupGame | null | undefined): string {
  if (!game) return "";
  return game.home ? `vs ${game.opponent}` : `@ ${game.opponent}`;
}

function matchupLine(player: LineupPlayer): string {
  const where = opponentLabel(player.game);
  if (!where) return "";
  const when = formatKickoff(player.game?.kickoff ?? null);
  return when ? `${where} · ${when}` : where;
}

function ideaCount(league: LineupLeague): number {
  return league.ideas.length;
}

function ideaLabel(count: number): string {
  return count === 1 ? "1 idea" : `${count} ideas`;
}

function StatusMark({ league }: { league: LineupLeague }) {
  if (league.status === "needs_attention") {
    return <AttentionCount count={league.problems.length + league.timing.length} />;
  }
  if (league.status === "close_call") {
    return <SideStatus label={ideaLabel(ideaCount(league))} />;
  }
  if (league.status === "all_set") {
    return <AllSetMark />;
  }
  return null;
}

function projectionColumn(value: number | null, gain: number | null) {
  if (value == null && gain == null) return null;
  return (
    <div className="shrink-0 text-right">
      {value != null ? (
        <div className="text-sm font-semibold text-(--text-primary) tabular-nums">
          {value.toFixed(1)}
        </div>
      ) : null}
      {gain != null ? (
        <div className="text-[11px] font-semibold text-(--accent) tabular-nums">
          +{gain.toFixed(1)}
        </div>
      ) : (
        <div className="text-[11px] text-(--text-secondary)">proj</div>
      )}
    </div>
  );
}

function SlotChip({ slot }: { slot: string }) {
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-(--surface-elevated) text-[11px] font-semibold text-(--text-secondary)">
      {slotChip(slot)}
    </span>
  );
}

function ProblemBlock({ problem }: { problem: LineupProblem }) {
  const [open, setOpen] = useState(false);
  const badge = REASON_BADGE[problem.reason];
  const visible = open ? problem.swaps : problem.swaps.slice(0, 3);
  const hidden = problem.swaps.length - 3;
  const bye = problem.reason === "bye";
  const starter = problem.starter;

  return (
    <div className="space-y-3 px-4 py-4">
      <div className="flex items-start gap-3">
        <SlotChip slot={problem.slot} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold text-(--text-primary)">
              {starter?.name ?? "Empty"}
            </p>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </div>
          <p className="mt-0.5 text-sm text-(--text-secondary)">
            {bye ? "Bye week" : starter ? matchupLine(starter) : ""}
          </p>
        </div>
        {bye ? null : starter ? projectionColumn(starter.projection, null) : null}
      </div>
      {problem.swaps.length > 0 ? (
        <div className="ml-4 border-l border-(--border) pl-4">
          <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
            Swap in
          </p>
          <ul className="mt-2 space-y-3">
            {visible.map((swap) => (
              <PlayerRow
                key={swap.playerId}
                variant="swap"
                name={swap.name}
                meta={swap.position}
                detail={matchupLine(swap)}
                trailing={projectionColumn(swap.projection, swap.gain)}
              />
            ))}
          </ul>
          {problem.swaps.length > 3 ? (
            <button
              type="button"
              className="mt-3 text-sm font-semibold text-(--accent)"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? "Show fewer" : `Show ${hidden} more`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TimingBlock({ row }: { row: LineupTiming }) {
  return (
    <div className="space-y-3 px-4 py-4">
      <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
        Timing
      </p>
      <p className="text-sm text-(--text-primary)">
        Keep your late player in {flexSentence(row.flexSlot)} for more options.
      </p>
      <TimingPlayer rowSlot={row.flexSlot} player={row.flex} emphasize={false} />
      <p className="flex items-center gap-2 text-sm text-(--text-secondary)">
        <ArrowDownUp aria-hidden className="size-4" />
        Swap with
      </p>
      <TimingPlayer rowSlot={row.regularSlot} player={row.regular} emphasize />
    </div>
  );
}

function TimingPlayer({
  rowSlot,
  player,
  emphasize,
}: {
  rowSlot: string;
  player: LineupPlayer;
  emphasize: boolean;
}) {
  const when = formatKickoff(player.game?.kickoff ?? null);
  const opp = opponentLabel(player.game);
  return (
    <div className="flex items-start gap-3">
      <SlotChip slot={rowSlot} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-(--text-primary)">{player.name}</p>
        <p className="text-sm text-(--text-secondary)">
          {[player.position, opp].filter(Boolean).join(" · ")}
        </p>
      </div>
      {when ? (
        <p
          className={cn(
            "text-sm",
            emphasize ? "font-semibold text-(--accent)" : "text-(--text-secondary)",
          )}
        >
          {when}
        </p>
      ) : null}
    </div>
  );
}

function IdeaSide({
  action,
  player,
  muted,
}: {
  action: string;
  player: LineupPlayer;
  muted?: boolean;
}) {
  const opponent = opponentLabel(player.game);
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p
        className={cn(
          "min-w-0 truncate text-sm",
          muted ? "text-(--text-secondary)" : "text-(--text-primary)",
        )}
      >
        <span className="font-semibold tracking-wide">{action}</span> {player.name}
        {player.position ? (
          <span className={muted ? undefined : "text-(--text-secondary)"}>
            {" "}
            {player.position}
          </span>
        ) : null}
      </p>
      {opponent ? (
        <p className="shrink-0 text-sm text-(--text-secondary)">{opponent}</p>
      ) : null}
    </div>
  );
}

function IdeaBlock({ ideas }: { ideas: LineupIdea[] }) {
  return (
    <div className="px-4 py-4">
      <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
        Consider starting
      </p>
      <ul className="mt-3 divide-y divide-(--border)">
        {ideas.map((idea) => {
          const positive = idea.gap > 0;
          const label =
            idea.gap === 0
              ? "Even"
              : positive
                ? `+${idea.gap.toFixed(1)}`
                : `−${Math.abs(idea.gap).toFixed(1)}`;
          return (
            <li
              key={`${idea.slot}-${idea.bench.playerId}`}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <SlotChip slot={idea.slot} />
              <div className="min-w-0 flex-1">
                <IdeaSide action="START" player={idea.bench} />
                <IdeaSide action="SIT" player={idea.starter} muted />
                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {idea.signals.map((signal) => (
                      <span
                        key={signal}
                        className="rounded-full bg-(--surface-elevated) px-2 py-0.5 text-xs text-(--text-secondary)"
                      >
                        {signal === "usage_up" ? "Usage up" : "Soft matchup"}
                      </span>
                    ))}
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        positive ? "text-(--accent)" : "text-(--text-secondary)",
                      )}
                    >
                      {label}
                    </div>
                    <div className="text-[11px] text-(--text-secondary)">proj</div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LeagueCard({ league }: { league: LineupLeague }) {
  return (
    <ToolLeagueCard leagueId={league.leagueId} missing={league.status === "no_roster"}>
      {league.problems.map((problem, index) => (
        <ProblemBlock
          key={`${problem.slot}-${problem.starter?.playerId ?? "empty"}-${index}`}
          problem={problem}
        />
      ))}
      {league.timing.map((row) => (
        <TimingBlock
          key={`${row.flexSlot}-${row.flex.playerId}-${row.regular.playerId}`}
          row={row}
        />
      ))}
      {league.ideas.length > 0 ? <IdeaBlock ideas={league.ideas} /> : null}
    </ToolLeagueCard>
  );
}

export function LineupBoard({
  data,
  onSelect,
}: {
  data: LineupResponse;
  onSelect?: (leagueId: string) => void;
}) {
  const checked = data.leagues.filter((league) => league.status !== "no_roster");
  const needs = data.leagues.filter((league) => league.status === "needs_attention");
  const close = data.leagues.filter((league) => league.status === "close_call");

  if (data.week == null) {
    return (
      <ToolEmpty
        title="No games this week"
        detail="Lineup checks start again when the NFL season does."
      />
    );
  }
  if (data.leagues.length === 0) {
    return (
      <ToolEmpty
        title="No leagues to check"
        detail="Lineup checks your Sleeper leagues that aren't best ball."
      />
    );
  }

  const attention = needs.length;
  const checkedAt = formatKickoff(data.checkedAt) ?? "";
  const closeCalls = close.length;
  let summary: ReactNode;
  if (attention > 0) {
    summary = (
      <>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          {attention} of {checked.length} leagues need attention
        </h1>
      </>
    );
  } else {
    const closeLine =
      closeCalls >= 2
        ? `${closeCalls} leagues have close calls.`
        : closeCalls === 1
          ? "1 league has a close call."
          : "Nothing to change this week.";
    summary = (
      <>
        <CheckedHero />
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          Lineups look set
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">
          {checked.length} leagues checked {checkedAt}. {closeLine}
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
      {data.projectionsAvailable ? null : (
        <div className="flex gap-3 rounded-lg border border-(--warning)/35 bg-(--warning)/10 px-3.5 py-3 text-sm text-(--warning)">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>
            Projections are unavailable right now, so upgrades are hidden. Empty slots,
            byes and injuries are still checked.
          </p>
        </div>
      )}
      <LeaguePicker
        leagues={data.leagues}
        groups={[
          { status: "needs_attention", title: "Needs attention" },
          { status: "close_call", title: "Close calls" },
          { status: "all_set", title: "All set" },
          { status: "no_roster", title: "Couldn't check" },
        ]}
        priority={["needs_attention", "close_call"]}
        mark={(league) => <StatusMark league={league} />}
        onSelect={onSelect}
      >
        {(league) => <LeagueCard league={league} />}
      </LeaguePicker>
    </div>
  );
}
