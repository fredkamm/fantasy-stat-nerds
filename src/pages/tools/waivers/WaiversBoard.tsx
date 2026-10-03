import { useEffect, useRef, useState } from "react";
import { ChartColumn, Link2, TrendingUp, X, type LucideIcon } from "lucide-react";
import type {
  WaiverAdd,
  WaiverIcon,
  WaiverMate,
  WaiversResponse,
} from "../../../../shared/api/waivers";
import { OpenInSleeper } from "../../../components/tools/ToolLeagueCard";
import { ToolEmpty } from "../../../components/tools/ToolStatus";
import { Select } from "../../../components/ui/Select";
import { formatKickoff } from "../../../lib/format/kickoff";

const ICONS: Record<WaiverIcon, { label: string; Icon: LucideIcon }> = {
  handcuff: { label: "Handcuff", Icon: Link2 },
  trending: { label: "Trending", Icon: TrendingUp },
  usage_up: { label: "Usage up", Icon: ChartColumn },
};

function Headshot({ playerId }: { playerId: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <span className="size-10 shrink-0 rounded-full bg-(--surface-elevated)" />;
  }
  return (
    <img
      src={`https://sleepercdn.com/content/nfl/players/thumb/${playerId}.jpg`}
      alt=""
      width={40}
      height={40}
      className="size-10 shrink-0 rounded-full bg-(--surface-elevated) object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function IconTile({
  kind,
  open,
  onToggle,
}: {
  kind: WaiverIcon;
  open: boolean;
  onToggle: () => void;
}) {
  const { label, Icon } = ICONS[kind];
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      className="relative inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-(--accent-soft) text-(--accent)"
      onClick={onToggle}
    >
      <Icon aria-hidden className="size-3.5" />
      {open ? (
        <span className="absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md bg-white px-2 py-1 text-xs font-medium whitespace-nowrap text-neutral-900 shadow-sm">
          {label}
        </span>
      ) : null}
    </button>
  );
}

function NeedsModal({ mates, onClose }: { mates: WaiverMate[]; onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaguemate-needs-title"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className="fixed inset-0 z-40 flex h-dvh w-full flex-col overflow-hidden bg-(--surface) pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4 pb-2">
        <h2
          id="leaguemate-needs-title"
          className="text-sm font-semibold text-(--text-primary)"
        >
          Leaguemates' needs
        </h2>
        <button
          type="button"
          aria-label="Close"
          className="inline-flex size-7 items-center justify-center rounded-md text-(--text-secondary)"
          onClick={onClose}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-(--border) overflow-y-auto">
        {mates.map((mate) => (
          <li
            key={`${mate.name}-${mate.need}`}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-(--text-primary)">{mate.name}</p>
              <p className="text-sm text-(--text-secondary)">Needs {mate.need}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {mate.faabLeft != null ? (
                <span className="font-semibold text-(--text-primary) tabular-nums">
                  ${mate.faabLeft}
                </span>
              ) : null}
              {mate.style ? (
                <span className="text-sm text-(--text-secondary)">{mate.style}</span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AddRow({
  add,
  rosterFull,
  openTip,
  onToggle,
}: {
  add: WaiverAdd;
  rosterFull: boolean;
  openTip: string | null;
  onToggle: (key: string) => void;
}) {
  const team = add.team ?? "";
  const meta = team ? `${add.position} · ${team}` : add.position;
  const proj = add.projection == null ? null : add.projection.toFixed(1);
  const showDrop = rosterFull && add.drop != null;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Headshot playerId={add.playerId} />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate font-semibold text-(--text-primary)">{add.name}</p>
          <p className="shrink-0 text-sm text-(--text-secondary)">{meta}</p>
          <span className="flex shrink-0 items-center gap-1">
            {add.icons.map((kind) => {
              const key = `${add.playerId}:${kind}`;
              return (
                <IconTile
                  key={kind}
                  kind={kind}
                  open={openTip === key}
                  onToggle={() => onToggle(key)}
                />
              );
            })}
          </span>
        </div>
        {proj || showDrop ? (
          <p className="mt-0.5 text-sm text-(--text-secondary)">
            {proj ? `${proj} proj` : null}
            {proj && showDrop ? " · " : null}
            {showDrop ? (
              <>
                Drop{" "}
                <span className="font-semibold text-(--text-primary)">
                  {add.drop?.name}
                </span>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
      {add.bid != null ? (
        <p className="shrink-0 text-base font-semibold text-(--accent) tabular-nums">
          ${add.bid}
        </p>
      ) : null}
    </li>
  );
}

export function WaiversBoard({
  data,
  onSelect,
}: {
  data: WaiversResponse;
  onSelect?: (leagueId: string) => void;
}) {
  const [leagueId, setLeagueId] = useState(data.leagues[0]?.leagueId ?? "");
  const [needsFor, setNeedsFor] = useState<string | null>(null);
  const [openTip, setOpenTip] = useState<string | null>(null);
  const selected =
    data.leagues.find((league) => league.leagueId === leagueId) ?? data.leagues[0];
  const needsOpen = needsFor === selected?.leagueId;

  useEffect(() => {
    if (selected?.leagueId) onSelect?.(selected.leagueId);
  }, [onSelect, selected?.leagueId]);

  function chooseLeague(next: string) {
    setLeagueId(next);
    setOpenTip(null);
  }

  if (data.week == null) {
    return (
      <ToolEmpty
        title="No games this week"
        detail="Waiver adds start again when the NFL season does."
      />
    );
  }
  if (data.leagues.length === 0 || !selected) {
    return (
      <ToolEmpty
        title="No leagues to check"
        detail="Waivers checks your Sleeper leagues that aren't best ball."
      />
    );
  }

  const checkedAt = formatKickoff(data.checkedAt) ?? "";

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
          Week {data.week} waivers
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--text-primary)">
          Your top waiver adds
        </h1>
        <p className="mt-1 text-sm text-(--text-secondary)">
          {data.leagues.length} leagues checked {checkedAt}.
        </p>
      </div>

      <Select
        label="League"
        labelHidden
        triggerClassName="h-12"
        showSelectedMark={false}
        value={selected.leagueId}
        options={data.leagues.map((league) => ({
          value: league.leagueId,
          label: league.name,
        }))}
        onChange={chooseLeague}
      />

      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-sm whitespace-nowrap text-(--text-primary)">
          {selected.faabLeft != null ? (
            <>
              <span className="font-semibold text-(--accent)">${selected.faabLeft}</span>
              {" FAAB left"}
              {selected.need ? " · " : null}
            </>
          ) : null}
          {selected.need ? (
            <>
              You need <span className="font-semibold">{selected.need}</span>
            </>
          ) : null}
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={needsOpen}
          className="shrink-0 rounded-full border border-(--accent) px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-(--accent)"
          onClick={() => setNeedsFor(needsOpen ? null : selected.leagueId)}
        >
          Leaguemates' needs
        </button>
      </div>

      {needsOpen ? (
        <NeedsModal mates={selected.leaguemates} onClose={() => setNeedsFor(null)} />
      ) : null}

      <section className="overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
        {selected.adds.length === 0 ? (
          <p className="px-4 py-4 text-sm text-(--text-secondary)">
            No adds worth making in this league.
          </p>
        ) : (
          <ul className="divide-y divide-(--border)">
            {selected.adds.map((add) => (
              <AddRow
                key={add.playerId}
                add={add}
                rosterFull={selected.rosterFull}
                openTip={openTip}
                onToggle={(key) =>
                  setOpenTip((current) => (current === key ? null : key))
                }
              />
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-xs text-(--text-secondary)">
        Trending data from Sleeper
      </p>
      <OpenInSleeper leagueId={selected.leagueId} inset={false} />
    </div>
  );
}
