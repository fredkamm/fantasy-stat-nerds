import { useState } from "react";
import { Link } from "react-router";
import type {
  ManagerH2hPreview,
  ManagerRivalrySeries,
} from "../../../shared/api/managerProfile";
import type { RivalryLabelDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { Badge, type BadgeTone } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { EmptyState } from "../ui/EmptyState";

type RivalFilter = "all" | "playoff";

export function ManagerRivalsCard({
  leagueId,
  managerId,
  preview,
}: {
  leagueId: string;
  managerId: string;
  preview: ManagerH2hPreview;
}) {
  const [filter, setFilter] = useState<RivalFilter>("all");
  const rows = filterSeries(preview.series, filter);
  const softSpot = preview.softSpot;
  const nemesis = preview.nemesis;

  return (
    <div id="rivals-panel" className="space-y-3">
      {softSpot || nemesis ? (
        <div
          className={cn(
            "grid gap-2",
            softSpot && nemesis ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {nemesis ? (
            <StoryTile
              leagueId={leagueId}
              managerId={managerId}
              item={nemesis}
              kicker="Nemesis"
              tone="danger"
            />
          ) : null}
          {softSpot ? (
            <StoryTile
              leagueId={leagueId}
              managerId={managerId}
              item={softSpot}
              kicker="Soft spot"
              tone="success"
            />
          ) : null}
        </div>
      ) : null}

      <ChipToggleGroup
        label="Rival filters"
        variant="pills"
        edgeFade
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All series" },
          { value: "playoff", label: "Playoff" },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState title="No series yet" description={emptyDescription(filter)} />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <ul className="divide-y divide-(--border)">
            {rows.map((item) => (
              <li key={item.managerBId}>
                <SeriesRow
                  leagueId={leagueId}
                  managerId={managerId}
                  item={item}
                  mode={filter === "playoff" ? "playoff" : "regular"}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Link
        to={`/leagues/${leagueId}/h2h?managerA=${encodeURIComponent(managerId)}`}
        className="min-h-touch inline-flex items-center gap-1.5 text-sm font-semibold"
      >
        Rivalry board
        <span aria-hidden>&rarr;</span>
      </Link>
    </div>
  );
}

function StoryTile({
  leagueId,
  managerId,
  item,
  kicker,
  tone,
}: {
  leagueId: string;
  managerId: string;
  item: ManagerRivalrySeries;
  kicker: string;
  tone: "success" | "danger";
}) {
  const name = opponentName(item);
  const meta = [
    shortRivalryLabel(item.rivalryLabel),
    item.currentStreak ? `streak ${item.currentStreak}` : null,
    item.playoffMeetings > 0 ? `${item.playoffMeetings} PO` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      to={seriesHref(leagueId, managerId, item.managerBId)}
      className="min-w-0 rounded-lg border border-(--border) bg-(--surface) p-3 transition hover:border-(--accent)"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {kicker}
      </p>
      <p className="mt-1.5 truncate font-medium text-(--text-primary)">{name}</p>
      <p
        className={cn(
          "font-display mt-1 text-2xl leading-none font-semibold tabular-nums",
          tone === "success" ? "text-(--success)" : "text-(--danger)",
        )}
      >
        {formatSeries(item)}
      </p>
      {meta ? (
        <p className="mt-1.5 truncate text-xs text-(--text-secondary)">{meta}</p>
      ) : null}
    </Link>
  );
}

function SeriesRow({
  leagueId,
  managerId,
  item,
  mode,
}: {
  leagueId: string;
  managerId: string;
  item: ManagerRivalrySeries;
  mode: "regular" | "playoff";
}) {
  const name = opponentName(item);
  const playoff = item.playoffRecord;
  const playoffPct =
    item.playoffMeetings > 0
      ? (playoff.wins + 0.5 * (playoff.ties ?? 0)) / item.playoffMeetings
      : null;

  const meetingsLine =
    mode === "playoff"
      ? countLabel(item.playoffMeetings, "playoff game")
      : [
          countLabel(item.games, "meeting"),
          item.currentStreak ? `streak ${item.currentStreak}` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const record = mode === "playoff" ? formatRecord(playoff) : formatSeries(item);

  const recordClass =
    mode === "playoff"
      ? recordTone(playoff.wins, playoff.losses)
      : seriesRecordClass(item);

  const statsLine =
    mode === "playoff"
      ? formatWholePct(playoffPct)
      : [
          formatWholePct(item.winPercentageForA),
          item.playoffMeetings > 0 ? `PO ${formatRecord(playoff)}` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const badge = rivalryBadge(item.rivalryLabel);

  return (
    <Link
      to={seriesHref(leagueId, managerId, item.managerBId)}
      className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-(--surface-elevated) sm:px-5"
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">{name}</p>
        <p className="mt-0.5 text-xs text-(--text-secondary)">{meetingsLine}</p>
        {badge ? (
          <span className="mt-1.5 inline-flex">
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </span>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className={cn("font-stat text-base font-semibold", recordClass)}>{record}</p>
        {statsLine ? (
          <p className="mt-0.5 text-xs text-(--text-secondary)">{statsLine}</p>
        ) : null}
      </div>
    </Link>
  );
}

function filterSeries(
  series: ManagerRivalrySeries[],
  filter: RivalFilter,
): ManagerRivalrySeries[] {
  if (filter === "playoff") {
    return [...series]
      .filter((row) => row.playoffMeetings > 0)
      .sort(
        (a, b) =>
          b.playoffMeetings - a.playoffMeetings ||
          b.playoffRecord.wins - a.playoffRecord.wins,
      );
  }
  return series.filter((row) => row.membershipStatus === "current");
}

function emptyDescription(filter: RivalFilter): string {
  if (filter === "playoff") {
    return "No playoff games against another manager in this league yet.";
  }
  return "No series against current leaguemates yet.";
}

function opponentName(item: ManagerRivalrySeries): string {
  return managerLabel({
    displayName: item.displayNameB,
    username: item.usernameB,
    managerId: item.managerBId,
  });
}

function formatSeries(item: ManagerRivalrySeries): string {
  return formatRecord({
    wins: item.winsForA,
    losses: item.winsForB,
    ties: item.ties,
  });
}

function seriesRecordClass(item: ManagerRivalrySeries): string {
  return recordTone(item.winsForA, item.winsForB);
}

function recordTone(wins: number, losses: number): string {
  if (wins > losses) return "text-(--success)";
  if (wins < losses) return "text-(--danger)";
  return "text-(--text-primary)";
}

function formatWholePct(value: number | null): string | null {
  if (value == null) return null;
  return `${Math.round(value * 100)}%`;
}

function shortRivalryLabel(label: RivalryLabelDto): string {
  switch (label) {
    case "Strong Rivalry":
    case "Rivalry":
      return "Rivalry";
    case "Competitive Series":
      return "Competitive";
    case "One-Sided Series":
      return "One-sided";
    case "Insufficient History":
      return "Thin";
  }
}

function rivalryBadge(label: RivalryLabelDto): { label: string; tone: BadgeTone } | null {
  if (label === "Insufficient History") return null;
  const short = shortRivalryLabel(label);
  if (short === "Rivalry") return { label: short, tone: "warning" };
  if (short === "Competitive") return { label: short, tone: "accent" };
  return { label: short, tone: "neutral" };
}

function seriesHref(leagueId: string, managerA: string, managerB: string): string {
  const params = new URLSearchParams({ managerA, managerB });
  return `/leagues/${leagueId}/h2h?${params}`;
}
