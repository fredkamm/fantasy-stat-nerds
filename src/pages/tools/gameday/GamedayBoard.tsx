import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type {
  GamedayLeagueRef,
  GamedayPlayer,
  GamedayReport,
  GamedaySide,
} from "../../../../shared/api/gameday";
import { GAMEDAY_PAGE_SIZE } from "../../../../shared/api/gameday";
import { LeagueAvatar } from "../../../components/layout/LeagueAvatar";
import { ManagerAvatar } from "../../../components/league/ManagerAvatar";
import { cn } from "../../../lib/cn";

function formatGamedayHeader(week: number | null, date: string): string {
  if (!week) return "No NFL week";
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return `Week ${week}`;
  const noonUtc = Date.UTC(year, month - 1, day, 16, 0, 0);
  const weekday =
    new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "America/New_York",
    })
      .format(new Date(noonUtc))
      .toUpperCase() || "";
  return `Week ${week} · ${weekday} ${month}/${day}`;
}

function formatDiff(diff: number): string {
  if (Math.abs(diff) < 0.05) return "0.0";
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toFixed(1)}`;
}

function diffClass(diff: number): string {
  if (diff > 0.05) return "text-(--success)";
  if (diff < -0.05) return "text-(--danger)";
  return "text-(--text-secondary)";
}

function formatPoints(points: number): string {
  return points.toFixed(1);
}

function formatStart(epochMs: number): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(epochMs));
}

function slotChip(slot: string): string {
  const key = slot.toUpperCase();
  if (key === "REC_FLEX") return "W/T";
  if (key === "WRRB_FLEX") return "W/R";
  if (key === "SUPER_FLEX") return "SF";
  return key;
}

function LiveLeft({ live, left }: { live: number; left: number }) {
  return (
    <span className="shrink-0 text-sm tabular-nums">
      <span className={live > 0 ? "text-(--success)" : "text-(--text-secondary)"}>
        {live} live
      </span>
      <span className="text-(--text-secondary)"> · {left} left</span>
    </span>
  );
}

function managerLabel(side: GamedaySide): string {
  return side.username || side.displayName || side.name;
}

function TeamLine({ side, open }: { side: GamedaySide; open: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ManagerAvatar
          url={side.avatarUrl}
          displayName={side.displayName}
          username={side.username}
          size="row"
        />
        <p className="min-w-0 truncate">
          <span className="font-semibold text-(--text-primary)">
            {managerLabel(side)}
          </span>
          {side.record ? (
            <span className="ml-2 text-sm text-(--text-secondary)">{side.record}</span>
          ) : null}
        </p>
      </div>
      {open ? <LiveLeft live={side.live} left={side.left} /> : null}
      <span className="w-16 shrink-0 text-right text-xl font-semibold text-(--text-primary) tabular-nums">
        {formatPoints(side.points)}
      </span>
    </div>
  );
}

function PlayerLine({ player }: { player: GamedayPlayer }) {
  const when = player.live
    ? "live"
    : player.kickoff != null
      ? formatStart(player.kickoff)
      : "";
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-(--surface-elevated) text-[11px] font-semibold text-(--text-secondary)">
        {slotChip(player.slot)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-(--text-primary)">
          {player.name}
          {player.team ? (
            <span className="ml-1.5 font-normal text-(--text-secondary)">
              {player.team}
            </span>
          ) : null}
        </p>
        <p className="truncate text-sm text-(--text-secondary)">
          {player.opponent}
          {when ? (
            <>
              {" · "}
              {player.live ? <span className="text-(--success)">live</span> : when}
            </>
          ) : null}
        </p>
      </div>
      <span className="w-12 shrink-0 text-right text-sm text-(--text-secondary) tabular-nums">
        {player.projection == null ? "—" : formatPoints(player.projection)}
      </span>
      <span
        className={cn(
          "w-12 shrink-0 text-right text-sm font-semibold tabular-nums",
          player.live && player.points != null
            ? "text-(--success)"
            : "text-(--text-primary)",
        )}
      >
        {player.points == null ? "" : formatPoints(player.points)}
      </span>
    </div>
  );
}

function SidePlayers({ title, players }: { title: string; players: GamedayPlayer[] }) {
  return (
    <div className="border-t border-(--border) pb-2">
      <div className="flex items-end justify-between px-4 pt-3">
        <p className="text-xs font-semibold tracking-wide text-(--text-secondary) uppercase">
          {title}
        </p>
        {players.length > 0 ? (
          <div className="flex gap-3 text-[11px] font-semibold tracking-wide text-(--text-secondary)">
            <span className="w-12 text-right">PROJ</span>
            <span className="w-12 text-right">PTS</span>
          </div>
        ) : null}
      </div>
      {players.length === 0 ? (
        <p className="px-4 py-3 text-sm text-(--text-secondary)">
          No players playing today.
        </p>
      ) : (
        players.map((player) => (
          <PlayerLine key={`${player.slot}-${player.playerId}`} player={player} />
        ))
      )}
    </div>
  );
}

function LeagueCard({
  report,
  open,
  onToggle,
}: {
  report: GamedayReport;
  open: boolean;
  onToggle: () => void;
}) {
  const bothEmpty =
    report.you.players.length === 0 && report.opponent.players.length === 0;
  const gap = report.median == null ? null : report.you.points - report.median;

  return (
    <section className="overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="w-full py-3 text-left"
      >
        <div className="flex items-center gap-3 px-4 pb-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="inline-flex size-5 shrink-0 overflow-hidden rounded-full">
              <LeagueAvatar name={report.name} url={report.avatarUrl} size={20} />
            </span>
            <span className="min-w-0 truncate text-(--text-primary)">{report.name}</span>
          </div>
          <span
            className={cn(
              "shrink-0 text-sm font-semibold tabular-nums",
              diffClass(report.diff),
            )}
          >
            {formatDiff(report.diff)}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 shrink-0 text-(--text-secondary) transition-transform",
              open && "rotate-180",
            )}
          />
        </div>
        <TeamLine side={report.you} open={open} />
        <TeamLine side={report.opponent} open={open} />
      </button>
      {open && gap != null && report.median != null ? (
        <div className="flex items-center justify-between border-t border-(--border) px-4 py-3 text-sm">
          <p className="text-(--text-secondary)">
            League median{" "}
            <span className={cn("font-semibold tabular-nums", diffClass(gap))}>
              {formatPoints(report.median)}
            </span>
          </p>
          <p className={cn("font-semibold tabular-nums", diffClass(gap))}>
            You {formatDiff(gap)}
          </p>
        </div>
      ) : null}
      {open && bothEmpty ? (
        <p className="border-t border-(--border) px-4 py-4 text-sm text-(--text-secondary)">
          No players playing today.
        </p>
      ) : null}
      {open && !bothEmpty ? (
        <>
          <SidePlayers title="You" players={report.you.players} />
          <SidePlayers
            title={managerLabel(report.opponent)}
            players={report.opponent.players}
          />
        </>
      ) : null}
    </section>
  );
}

export function GamedayBoard({
  week,
  date,
  leagues,
  reports,
  loadingMore,
  onShowMore,
}: {
  week: number | null;
  date: string;
  leagues: GamedayLeagueRef[];
  reports: GamedayReport[];
  loadingMore: boolean;
  onShowMore: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = new Set(reports.map((report) => report.leagueId));
  const remaining = leagues.filter((league) => !shown.has(league.leagueId)).length;
  const nextCount = Math.min(GAMEDAY_PAGE_SIZE, remaining);

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold tracking-wide text-(--text-secondary) uppercase">
        {formatGamedayHeader(week, date)}
      </p>
      {reports.length === 0 ? (
        <p className="text-sm text-(--text-secondary)">No leagues on this slate.</p>
      ) : (
        reports.map((report) => (
          <LeagueCard
            key={report.leagueId}
            report={report}
            open={openId === report.leagueId}
            onToggle={() =>
              setOpenId((current) =>
                current === report.leagueId ? null : report.leagueId,
              )
            }
          />
        ))
      )}
      {remaining > 0 ? (
        <button
          type="button"
          disabled={loadingMore}
          onClick={onShowMore}
          className="min-h-12 w-full rounded-lg border border-(--border) text-sm font-semibold text-(--accent) disabled:opacity-60"
        >
          {loadingMore
            ? "Loading…"
            : remaining < GAMEDAY_PAGE_SIZE
              ? `Show ${nextCount} more leagues`
              : "Show more"}
        </button>
      ) : null}
    </div>
  );
}
