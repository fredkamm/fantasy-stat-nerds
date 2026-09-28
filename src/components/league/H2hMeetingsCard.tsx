import { useState } from "react";
import type { H2hMeetingDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { meetingKey } from "../../lib/h2h/meetingFormat";
import { EmptyState } from "../ui/EmptyState";
import { Pagination } from "../ui/Pagination";

const MEETINGS_PAGE_SIZE = 15;

export function MeetingBadges({ meeting }: { meeting: H2hMeetingDto }) {
  const championship = meeting.isChampionshipMeeting;
  const playoff =
    !championship && (meeting.isEliminationMeeting || meeting.stage === "playoffs");

  const label = championship
    ? "Championship"
    : playoff
      ? "Playoff"
      : meeting.stage === "regular"
        ? "Regular"
        : meeting.stage;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        championship
          ? "border-(--accent) text-(--accent)"
          : playoff
            ? "border-(--warning) text-(--warning)"
            : "border-(--border) text-(--text-secondary)",
      )}
    >
      {label}
    </span>
  );
}

export function H2hMeetingsCard({
  meetings,
  nameA,
  nameB,
  gameCount,
}: {
  meetings: H2hMeetingDto[];
  nameA: string;
  nameB: string;
  /** Header total when `meetings` is only the visible sneak peek. */
  gameCount?: number;
}) {
  const [page, setPage] = useState(1);
  const ordered = [...meetings].toReversed();
  const total = gameCount ?? ordered.length;
  const pageCount = Math.max(1, Math.ceil(ordered.length / MEETINGS_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * MEETINGS_PAGE_SIZE;
  const slice = ordered.slice(start, start + MEETINGS_PAGE_SIZE);

  if (ordered.length === 0) {
    return (
      <EmptyState
        title="No meetings yet"
        description="These managers have not played each other."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="shadow-soft overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
        <div className="flex items-baseline justify-between gap-3 border-b border-(--border) px-3 py-2.5 sm:px-4">
          <h3 className="text-sm font-medium text-(--text-secondary)">All meetings</h3>
          <p className="text-sm text-(--text-secondary)">{countLabel(total, "game")}</p>
        </div>
        <ul className="divide-y divide-(--border)">
          {slice.map((meeting) => (
            <li key={meetingKey(meeting)}>
              <MeetingRow meeting={meeting} nameA={nameA} nameB={nameB} />
            </li>
          ))}
        </ul>
      </div>
      <Pagination
        page={safePage}
        pageCount={pageCount}
        onPageChange={setPage}
        label="Meeting pages"
        summary={
          ordered.length > MEETINGS_PAGE_SIZE
            ? `${start + 1}–${Math.min(start + MEETINGS_PAGE_SIZE, ordered.length)} of ${ordered.length} games`
            : undefined
        }
      />
    </div>
  );
}

function MeetingRow({
  meeting,
  nameA,
  nameB,
}: {
  meeting: H2hMeetingDto;
  nameA: string;
  nameB: string;
}) {
  const aWon = meeting.outcomeForA === "win";
  const bWon = meeting.outcomeForA === "loss";
  const tied = meeting.outcomeForA === "tie";
  const marker = aWon ? "W" : bWon ? "L" : tied ? "T" : null;

  return (
    <div className="space-y-2 px-3 py-2.5 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-stat text-xs text-(--text-secondary)">
          {meeting.season ?? "?"} · W{meeting.week}
        </p>
        <MeetingBadges meeting={meeting} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <p className="min-w-0 text-sm font-semibold wrap-break-word text-(--text-primary)">
          {nameA}
        </p>

        <div className="flex flex-col items-center gap-0.5">
          <p className="font-display flex items-baseline gap-1.5 text-lg leading-none font-semibold tabular-nums">
            <span className={aWon ? "text-(--success)" : "text-(--text-primary)"}>
              {meeting.managerAScore.toFixed(1)}
            </span>
            <span className="text-(--text-secondary)" aria-hidden>
              –
            </span>
            <span className={bWon ? "text-(--success)" : "text-(--text-primary)"}>
              {meeting.managerBScore.toFixed(1)}
            </span>
          </p>
          {marker ? (
            <span
              className={cn(
                "font-stat text-[11px] leading-none font-bold",
                aWon && "text-(--success)",
                bWon && "text-(--danger)",
                tied && "text-(--text-secondary)",
              )}
              aria-label={aWon ? `${nameA} win` : bWon ? `${nameA} loss` : "Tie"}
            >
              {marker}
            </span>
          ) : null}
        </div>

        <p className="min-w-0 text-right text-sm font-semibold wrap-break-word text-(--text-primary)">
          {nameB}
        </p>
      </div>
    </div>
  );
}
