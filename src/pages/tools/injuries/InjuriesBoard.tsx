import { useMemo, useState, type ReactNode } from "react";
import { Check, ExternalLink } from "lucide-react";
import type {
  InjuryAction,
  InjuryActionKind,
  InjuryLeague,
  InjuryPlayer,
  InjuriesResponse,
} from "../../../../shared/api/injuries";
import { Select, type SelectOption } from "../../../components/ui/Select";
import { formatKickoff } from "../../../lib/format/kickoff";
import { cn } from "../../../lib/cn";

const ALL_SET_PREVIEW = 6;

const TAG: Record<InjuryActionKind, { label: string; className: string }> = {
  move_off_ir: {
    label: "Move off IR",
    className: "border-(--warning) text-(--warning)",
  },
  move_to_ir: {
    label: "Move to IR",
    className: "border-(--accent) text-(--accent)",
  },
  bench: {
    label: "Bench him",
    className: "border-(--danger) text-(--danger)",
  },
  watch: {
    label: "Watch",
    className: "border-(--warning) text-(--warning)",
  },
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
    return (
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-(--warning) text-xs font-bold text-(--background)">
        {attentionCount(league)}
      </span>
    );
  }
  if (league.status === "watch") {
    const count = watchCount(league);
    return (
      <span className="inline-flex items-center gap-2 text-sm text-(--text-secondary)">
        {count} to watch
        <span className="size-2 rounded-full bg-(--accent)" aria-hidden />
      </span>
    );
  }
  if (league.status === "all_set") {
    return <Check aria-hidden className="size-4 text-(--accent)" />;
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
        over ? "text-(--warning)" : "text-(--text-secondary)",
      )}
    >
      IR is full:{" "}
      <span className="font-semibold">
        {league.ir.used} of {league.ir.slots} slots used.
      </span>
      {over ? " Sleeper won't let you make moves until one comes off." : null}
    </p>
  );
}

function ActionTag({ action, full }: { action: InjuryActionKind; full: boolean }) {
  const tag = TAG[action];
  const grey = action === "move_to_ir" && full;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold",
        grey ? "border-(--border) text-(--text-secondary)" : tag.className,
      )}
    >
      {tag.label}
    </span>
  );
}

function ActionRow({ action, full }: { action: InjuryAction; full: boolean }) {
  const meta = playerMeta(action);
  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold text-(--text-primary)">
          {action.name}
          {meta ? (
            <span className="font-normal text-(--text-secondary)"> {meta}</span>
          ) : null}
        </p>
        <p className="mt-0.5 text-sm text-(--text-secondary)">{action.reason}</p>
      </div>
      <ActionTag action={action.action} full={full} />
    </div>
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
          {players.map((player) => {
            const meta = playerMeta(player);
            return (
              <li key={player.playerId}>
                <p className="font-semibold text-(--text-primary)">
                  {player.name}
                  {meta ? (
                    <span className="font-normal text-(--text-secondary)"> {meta}</span>
                  ) : null}
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function OpenInSleeper({ leagueId }: { leagueId: string }) {
  return (
    <a
      href={`https://sleeper.com/leagues/${leagueId}`}
      target="_blank"
      rel="noreferrer"
      className="mx-4 mb-4 flex min-h-12 items-center justify-center gap-2 rounded-lg border border-(--accent) text-sm font-semibold text-(--accent)"
    >
      Open in Sleeper
      <ExternalLink aria-hidden className="size-4" />
    </a>
  );
}

function clearCopy(league: InjuryLeague): string {
  if (league.ir.slots === 0) return "Nothing to change in this league.";
  return `Nothing to change in this league. IR has ${league.ir.used} of ${league.ir.slots} slots used.`;
}

function LeagueCard({ league }: { league: InjuryLeague }) {
  const full = irFull(league);
  return (
    <section className="overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
      {league.status === "no_roster" ? (
        <p className="px-4 py-4 text-sm text-(--text-secondary)">
          We couldn&apos;t find your roster in this league.
        </p>
      ) : (
        <div className="divide-y divide-(--border)">
          <IrNote league={league} />
          {league.actions.length === 0 ? (
            <p className="px-4 py-4 text-sm text-(--text-secondary)">
              {clearCopy(league)}
            </p>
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
        </div>
      )}
      <OpenInSleeper leagueId={league.leagueId} />
    </section>
  );
}

function EmptyInjuries({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="space-y-4">
      <div className="flex size-12 items-center justify-center rounded-lg bg-(--surface-elevated) text-(--text-secondary)">
        <Check aria-hidden className="size-5" />
      </div>
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          {title}
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">{detail}</p>
      </div>
    </div>
  );
}

function defaultLeagueId(leagues: InjuryLeague[]): string {
  return (
    leagues.find((league) => league.status === "needs_attention")?.leagueId ??
    leagues.find((league) => league.status === "watch")?.leagueId ??
    leagues[0]?.leagueId ??
    ""
  );
}

export function InjuriesBoard({ data }: { data: InjuriesResponse }) {
  const checked = data.leagues.filter((league) => league.status !== "no_roster");
  const needs = data.leagues.filter((league) => league.status === "needs_attention");
  const watching = data.leagues.filter((league) => league.status === "watch");
  const ready = data.leagues.filter((league) => league.status === "all_set");
  const missed = data.leagues.filter((league) => league.status === "no_roster");
  const [leagueId, setLeagueId] = useState(() => defaultLeagueId(data.leagues));
  const [showAllReady, setShowAllReady] = useState(false);
  const selected =
    data.leagues.find((league) => league.leagueId === leagueId) ?? data.leagues[0];

  const options = useMemo(() => {
    const visibleReady = showAllReady ? ready : ready.slice(0, ALL_SET_PREVIEW);
    const rows: Array<{ league: InjuryLeague; group: string }> = [
      ...needs.map((league) => ({ league, group: `Needs attention · ${needs.length}` })),
      ...watching.map((league) => ({ league, group: `To watch · ${watching.length}` })),
      ...visibleReady.map((league) => ({ league, group: `All set · ${ready.length}` })),
      ...missed.map((league) => ({
        league,
        group: `Couldn't check · ${missed.length}`,
      })),
    ];
    return rows;
  }, [needs, watching, ready, missed, showAllReady]);

  if (data.week == null) {
    return (
      <EmptyInjuries
        title="No games this week"
        detail="Injury checks start again when the NFL season does."
      />
    );
  }
  if (data.leagues.length === 0) {
    return (
      <EmptyInjuries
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
      <>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          {headline}
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">
          Checked {checkedAt}. Questionable players aren&apos;t listed.
        </p>
      </>
    );
  } else {
    summary = (
      <>
        <div className="mb-3 flex size-12 items-center justify-center rounded-lg bg-(--accent-soft) text-(--accent)">
          <Check aria-hidden className="size-5" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          No injury moves needed
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">
          {checked.length} leagues checked {checkedAt}.
        </p>
      </>
    );
  }

  const selectOptions: SelectOption[] = options.map(({ league, group }) => ({
    value: league.leagueId,
    label: league.name,
    group,
    muted: league.status === "all_set" || league.status === "no_roster",
    trailing: <StatusMark league={league} />,
  }));
  const hiddenReady = ready.length - ALL_SET_PREVIEW;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
          Week {data.week}
        </p>
        {summary}
      </div>
      {selected ? (
        <>
          <Select
            label="League"
            labelHidden
            menuPlacement="inline"
            triggerClassName="h-12"
            value={selected.leagueId}
            options={selectOptions}
            onChange={setLeagueId}
            triggerTrailing={<StatusMark league={selected} />}
            footer={
              !showAllReady && hiddenReady > 0 ? (
                <button
                  type="button"
                  className="text-sm font-semibold text-(--accent)"
                  onClick={() => setShowAllReady(true)}
                >
                  Show {hiddenReady} more
                </button>
              ) : null
            }
          />
          <LeagueCard league={selected} />
        </>
      ) : null}
    </div>
  );
}
