import { Link } from "react-router";
import type { H2hMeetingDto, H2hSeriesResponse } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { meetingKey } from "../../lib/h2h/meetingFormat";
import { EmptyState } from "../ui/EmptyState";
import { MeetingBadges } from "./H2hMeetingsCard";

type NotableRow = {
  label: string;
  meeting: H2hMeetingDto;
  stat: string;
  tone: "accent" | "success" | "danger" | "warning";
  newRow?: boolean;
};

export function notablePreview(data: H2hSeriesResponse, nameA: string, nameB: string): string {
  const meeting = data.series.closestGame ?? data.series.mostRecent;
  if (!meeting) return "No notable games yet.";
  return `${nameA} ${meeting.managerAScore.toFixed(1)} – ${meeting.managerBScore.toFixed(1)} ${nameB}`;
}

export function H2hNotablesCard({
  data,
  nameA,
  nameB,
}: {
  data: H2hSeriesResponse;
  nameA: string;
  nameB: string;
}) {
  const quality: NotableRow[] = [];
  const blowouts: NotableRow[] = [];

  if (data.series.closestGame) {
    quality.push({
      label: "Closest",
      meeting: data.series.closestGame,
      stat: `Margin ${data.series.closestGame.margin.toFixed(1)}`,
      tone: "warning",
    });
  }
  if (data.series.highestCombined) {
    quality.push({
      label: "Highest combined",
      meeting: data.series.highestCombined,
      stat: `${data.series.highestCombined.combined.toFixed(1)} pts`,
      tone: "accent",
    });
  }
  if (data.series.biggestWinForA) {
    blowouts.push({
      label: `${nameA} blowout`,
      meeting: data.series.biggestWinForA,
      stat: `Won by ${data.series.biggestWinForA.margin.toFixed(1)}`,
      tone: "success",
    });
  }
  if (data.series.biggestWinForB) {
    blowouts.push({
      label: `${nameB} blowout`,
      meeting: data.series.biggestWinForB,
      stat: `Won by ${data.series.biggestWinForB.margin.toFixed(1)}`,
      tone: "danger",
    });
  }
  if (blowouts[0] && blowouts.length === 2) {
    blowouts[0] = { ...blowouts[0], newRow: quality.length % 2 === 1 };
  }

  const rows = [...quality, ...blowouts];

  if (rows.length === 0) {
    return (
      <div className="pt-4">
        <EmptyState
          title="No notable games"
          description="Need scored meetings before closest and blowout games show up."
        />
      </div>
    );
  }

  return (
    <ul className="grid gap-2 pt-4 sm:grid-cols-2">
      {rows.map((row) => (
        <li
          key={`${row.label}-${meetingKey(row.meeting)}`}
          className={row.newRow ? "sm:col-start-1" : undefined}
        >
          <NotableTile row={row} nameA={nameA} nameB={nameB} />
        </li>
      ))}
    </ul>
  );
}

function NotableTile({
  row,
  nameA,
  nameB,
}: {
  row: NotableRow;
  nameA: string;
  nameB: string;
}) {
  const { meeting, label, stat, tone } = row;
  const aWon = meeting.outcomeForA === "win";
  const bWon = meeting.outcomeForA === "loss";

  return (
    <Link
      to={meeting.evidencePath}
      className="block h-full min-w-0 rounded-lg border border-(--border) bg-(--surface-elevated) p-3 transition hover:border-(--accent) hover:shadow-glow"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
          {label}
        </p>
        <MeetingBadges meeting={meeting} />
      </div>
      <p className="mt-2 font-display text-xl font-semibold tabular-nums leading-none text-(--text-primary) sm:text-2xl">
        <span className={aWon ? "text-(--success)" : undefined}>
          {meeting.managerAScore.toFixed(1)}
        </span>
        <span className="mx-1.5 text-(--text-secondary)">–</span>
        <span className={bWon ? "text-(--success)" : undefined}>
          {meeting.managerBScore.toFixed(1)}
        </span>
      </p>
      <p className="mt-1.5 truncate text-xs text-(--text-secondary)">
        {nameA} vs {nameB}
      </p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="font-display font-semibold tabular-nums text-(--text-primary)">
          {meeting.season ?? "?"} · W{meeting.week}
        </p>
        <p
          className={cn(
            "shrink-0 font-mono text-sm font-semibold tabular-nums",
            tone === "success" && "text-(--success)",
            tone === "danger" && "text-(--danger)",
            tone === "warning" && "text-(--warning)",
            tone === "accent" && "text-(--accent)",
          )}
        >
          {stat}
        </p>
      </div>
    </Link>
  );
}
