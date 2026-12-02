import { useState } from "react";
import type { H2hMeetingDto } from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { meetingKey } from "../../lib/h2h/meetingFormat";
import { EmptyState } from "../ui/EmptyState";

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
        "text-[11px] font-semibold",
        championship
          ? "text-(--accent)"
          : playoff
            ? "text-[#f2c14e]"
            : "text-(--text-secondary)",
      )}
    >
      {label}
    </span>
  );
}

export function MeetingScore({ meeting }: { meeting: H2hMeetingDto }) {
  const aWon = meeting.outcomeForA === "win";
  const bWon = meeting.outcomeForA === "loss";

  return (
    <p className="font-display text-[20px] leading-none tracking-[-0.02em] whitespace-nowrap min-[900px]:text-2xl">
      <span
        className={
          aWon ? "font-bold text-(--accent)" : "font-semibold text-(--text-secondary)"
        }
      >
        {meeting.managerAScore.toFixed(1)}
      </span>
      <span className="px-1.25 text-[15px] font-semibold text-[#76879b]" aria-hidden>
        -
      </span>
      <span
        className={
          bWon ? "font-bold text-(--accent)" : "font-semibold text-(--text-secondary)"
        }
      >
        {meeting.managerBScore.toFixed(1)}
      </span>
    </p>
  );
}

export function H2hMeetingsCard({
  meetings,
  gameCount,
  paging = true,
}: {
  meetings: H2hMeetingDto[];
  /** Header total when `meetings` is only the visible sneak peek. */
  gameCount?: number;
  /** Signed-out peek shows the latest meeting without the pager. */
  paging?: boolean;
}) {
  const [page, setPage] = useState(1);
  const ordered = [...meetings].toReversed();
  const total = gameCount ?? ordered.length;
  const pageCount = Math.max(1, Math.ceil(ordered.length / MEETINGS_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * MEETINGS_PAGE_SIZE;
  const slice = paging ? ordered.slice(start, start + MEETINGS_PAGE_SIZE) : ordered;

  if (ordered.length === 0) {
    return (
      <EmptyState
        title="No meetings yet"
        description="These managers have not played each other."
      />
    );
  }

  return (
    <div>
      <div className="mt-4 mb-1 flex items-baseline justify-between">
        <h3 className="font-display text-[18px] font-bold tracking-[-0.02em] text-(--text-primary)">
          All meetings
        </h3>
        <p className="text-[13px] text-[#76879b]">{countLabel(total, "game")}</p>
      </div>
      <div className="relative py-2">
        <div
          className="absolute top-0 bottom-2 left-1/2 w-px -translate-x-1/2 bg-(--border)"
          aria-hidden
        />
        <ul>
          {slice.map((meeting) => (
            <li key={meetingKey(meeting)}>
              <MeetingRow meeting={meeting} />
            </li>
          ))}
        </ul>
      </div>
      {paging ? (
        <MeetingsPager page={safePage} pageCount={pageCount} onPageChange={setPage} />
      ) : null}
    </div>
  );
}

function MeetingsPager({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  const atStart = page <= 1;
  const atEnd = page >= pageCount;

  return (
    <nav
      aria-label="Meeting pages"
      className="mt-1 flex items-center justify-center gap-5.5 border-t border-(--border) pt-5.5 pb-2.5 font-['JetBrains_Mono',ui-monospace,monospace] text-xs tracking-[0.08em]"
    >
      <button
        type="button"
        disabled={atStart}
        onClick={() => onPageChange(page - 1)}
        className={pagerEndClass(atStart)}
      >
        Previous
      </button>
      <span className="font-semibold text-(--text-secondary)">
        {page} / {pageCount}
      </span>
      <button
        type="button"
        disabled={atEnd}
        onClick={() => onPageChange(page + 1)}
        className={pagerEndClass(atEnd)}
      >
        Next
      </button>
    </nav>
  );
}

function pagerEndClass(disabled: boolean): string {
  return cn(
    disabled
      ? "cursor-default font-medium text-[#76879b]"
      : "font-semibold text-(--text-secondary)",
  );
}

function MeetingRow({ meeting }: { meeting: H2hMeetingDto }) {
  const aWon = meeting.outcomeForA === "win";
  const bWon = meeting.outcomeForA === "loss";
  const onRight = bWon;

  return (
    <div className="grid grid-cols-[1fr_14px_1fr] items-center py-3.5 min-[900px]:py-5">
      {onRight ? <span /> : <Bout meeting={meeting} align="right" />}
      <span
        className={cn(
          "relative z-1 size-2.25 justify-self-center rounded-full border-2 bg-(--background)",
          aWon ? "border-(--accent)" : "border-(--text-secondary)",
        )}
      />
      {onRight ? <Bout meeting={meeting} align="left" /> : <span />}
    </div>
  );
}

function Bout({ meeting, align }: { meeting: H2hMeetingDto; align: "left" | "right" }) {
  return (
    <div
      className={cn(
        "min-w-0",
        align === "right"
          ? "justify-self-end pr-3.5 text-right"
          : "justify-self-start pl-3.5 text-left",
      )}
    >
      <div className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.06em] whitespace-nowrap text-[#76879b]">
        {meeting.season ?? "?"} · W{meeting.week}
      </div>
      <div className="mt-0.5 mb-1.25">
        <MeetingBadges meeting={meeting} />
      </div>
      <MeetingScore meeting={meeting} />
    </div>
  );
}
