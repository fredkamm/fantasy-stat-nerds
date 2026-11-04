import { useEffect, useRef, useState } from "react";
import {
  ChartColumn,
  ChevronDown,
  Link2,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import type {
  WaiverAdd,
  WaiverAvailability,
  WaiverIcon,
  WaiverMate,
  WaiverStyle,
  WaiversResponse,
} from "../../../../shared/api/waivers";
import { sleeperAvatarUrl } from "../../../../shared/sleeper/display";
import { ManagerAvatar } from "../../../components/league/ManagerAvatar";
import { OpenInSleeper } from "../../../components/tools/ToolLeagueCard";
import { ToolEmpty } from "../../../components/tools/ToolStatus";
import { Select } from "../../../components/ui/Select";
import { useFocusTrap } from "../../../components/ui/useFocusTrap";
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

const STYLE_PILL: Record<WaiverStyle, string> = {
  Aggressive: "bg-[rgb(240_163_94/0.13)] text-[#f0a35e]",
  Active: "bg-[rgb(69_199_184/0.13)] text-[#45c7b8]",
  Steady: "bg-[rgb(147_161_179/0.13)] text-(--text-secondary)",
  Conservative: "bg-[rgb(111_168_255/0.13)] text-[#6fa8ff]",
  Quiet: "bg-[rgb(109_123_141/0.13)] text-[#6d7b8d]",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-(--text-secondary)">{label}</p>
      <p className="text-xl font-semibold text-(--text-primary) tabular-nums">{value}</p>
    </div>
  );
}

function AvailabilityList({ rows }: { rows: WaiverAvailability[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows : rows.slice(0, 2);
  const hidden = rows.length - visible.length;
  return (
    <div className="border-t border-(--border) px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
        Out or on bye
      </p>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-(--text-secondary)">Everyone is playing</p>
      ) : (
        <ul className="mt-2">
          {visible.map((row) => (
            <li
              key={`${row.name}-${row.tag}-${row.team ?? ""}`}
              className="flex items-center gap-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-(--text-primary)">{row.name}</p>
                <p className="text-sm text-(--text-secondary)">
                  {row.team ? `${row.pos} · ${row.team}` : row.pos}
                </p>
              </div>
              <span
                className={
                  row.tag === "Bye"
                    ? "shrink-0 rounded-full bg-(--surface-elevated) px-2 py-0.5 text-xs text-(--text-secondary)"
                    : "shrink-0 rounded-full bg-(--danger-soft) px-2 py-0.5 text-xs font-semibold text-(--danger)"
                }
              >
                {row.tag}
              </span>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <button
          type="button"
          className="mt-1 text-sm font-semibold text-(--accent)"
          onClick={() => setExpanded(true)}
        >
          Show {hidden} more
        </button>
      ) : null}
    </div>
  );
}

function MateDetails({ mate }: { mate: WaiverMate }) {
  if (mate.faabLeft == null) return <AvailabilityList rows={mate.outOrBye} />;
  return (
    <>
      {mate.avgBid == null ? (
        <p className="px-4 pb-3 text-sm text-(--text-secondary)">No bids yet</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 pb-3">
            <Stat label="Avg bid" value={`$${mate.avgBid}`} />
            <Stat label="Bids won" value={String(mate.bidsWon ?? 0)} />
            <Stat label="Max bid" value={`$${mate.maxBid ?? 0}`} />
            <Stat
              label="% bids won"
              value={mate.winPct == null ? "—" : `${mate.winPct}%`}
            />
          </div>
          <div className="border-t border-(--border) px-4 py-3">
            <p className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
              Spends most FAAB on
            </p>
            <ul className="mt-3 space-y-2.5">
              {(mate.spentByPos ?? []).map((row) => (
                <li key={row.pos} className="flex items-center gap-3">
                  <span className="w-6 text-xs font-semibold text-(--text-primary)">
                    {row.pos}
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-(--border)">
                    <span
                      className="block h-full rounded-full bg-(--accent)"
                      style={{ width: `${Math.min(100, Math.max(0, row.pct))}%` }}
                    />
                  </span>
                  <span className="w-10 text-right text-xs text-(--text-secondary) tabular-nums">
                    {row.pct}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      <AvailabilityList rows={mate.outOrBye} />
    </>
  );
}

function NeedsModal({
  leagueName,
  mates,
  onClose,
}: {
  leagueName: string;
  mates: WaiverMate[];
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  useFocusTrap(true, panelRef, onClose);

  return (
    <div className="fixed inset-x-0 top-[calc(3.25rem+env(safe-area-inset-top))] bottom-0 z-40 flex justify-center px-3 pt-6 pb-3 sm:inset-0 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close leaguemates' needs"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="leaguemate-needs-title"
        className="shadow-soft relative z-10 flex h-full min-h-0 w-full max-w-lg flex-col overflow-hidden rounded-xl border border-(--border) bg-(--surface) sm:h-auto sm:max-h-[min(52rem,90dvh)]"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 px-4 pt-4 pb-3">
          <div className="min-w-0">
            <h2
              id="leaguemate-needs-title"
              className="text-base font-semibold text-(--text-primary)"
            >
              Leaguemates' needs
            </h2>
            <p className="text-sm text-(--text-secondary)">
              {leagueName} · Bid history, last 3 seasons
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-(--border) text-(--text-secondary)"
            onClick={onClose}
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-(--border) overflow-y-auto border-t border-(--border)">
          {mates.map((mate, index) => {
            const open = openIndex === index;
            return (
              <li key={`${mate.name}-${index}`}>
                <button
                  type="button"
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                  onClick={() => setOpenIndex(open ? null : index)}
                >
                  <ManagerAvatar
                    url={sleeperAvatarUrl(mate.avatar)}
                    displayName={mate.name}
                    username={null}
                    size="xs"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-(--text-primary)">
                      {mate.name}
                      {mate.self ? (
                        <span className="ml-1.5 font-normal text-(--text-secondary)">
                          You
                        </span>
                      ) : null}
                    </span>
                    <span className="block truncate text-sm text-(--text-secondary)">
                      Needs{" "}
                      {mate.needs.length > 0 ? (
                        <span className="font-semibold text-(--text-primary)">
                          {mate.needs.join(", ")}
                        </span>
                      ) : (
                        "Set"
                      )}
                    </span>
                    {mate.faabLeft != null ? (
                      <span className="block text-sm text-(--text-secondary)">
                        <span className="font-semibold text-(--text-primary) tabular-nums">
                          ${mate.faabLeft}
                        </span>
                        {" left"}
                      </span>
                    ) : null}
                  </span>
                  {mate.style ? (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STYLE_PILL[mate.style]}`}
                    >
                      {mate.style}
                    </span>
                  ) : null}
                  <ChevronDown
                    aria-hidden
                    className={`size-4 shrink-0 text-(--text-secondary) ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open ? <MateDetails mate={mate} /> : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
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
              {" FAAB left · "}
            </>
          ) : null}
          {selected.need ? (
            <>
              You need <span className="font-semibold">{selected.need}</span>
            </>
          ) : (
            "Needs: none"
          )}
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
      {selected.openSpots > 0 ? (
        <p className="text-sm text-(--text-primary)">
          {selected.openSpots === 1
            ? "1 open roster spot · no drop needed"
            : `${selected.openSpots} open roster spots · no drop needed`}
        </p>
      ) : selected.rosterFull && selected.adds.length === 0 ? (
        <p className="text-sm text-(--text-primary)">No adds worth a drop this week.</p>
      ) : null}

      {needsOpen ? (
        <NeedsModal
          leagueName={selected.name}
          mates={selected.leaguemates}
          onClose={() => setNeedsFor(null)}
        />
      ) : null}

      {selected.rosterFull && selected.adds.length === 0 ? null : (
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
      )}

      <p className="text-center text-xs text-(--text-secondary)">
        Trending data from Sleeper
      </p>
      <OpenInSleeper leagueId={selected.leagueId} inset={false} />
    </div>
  );
}
