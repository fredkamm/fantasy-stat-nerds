import { useState } from "react";
import { Link } from "react-router";
import type { H2hMeetingDto } from "../../../shared/api/h2h";
import { meetingKey, outcomeClass, outcomeLabel } from "../../lib/h2h/meetingFormat";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { Pagination } from "../ui/Pagination";

const MEETINGS_PAGE_SIZE = 15;

export function MeetingBadges({ meeting }: { meeting: H2hMeetingDto }) {
  return (
    <div className="flex flex-wrap justify-end gap-1">
      <Badge>{meeting.stage}</Badge>
      {meeting.isChampionshipMeeting ? <Badge tone="accent">Championship</Badge> : null}
      {meeting.isEliminationMeeting && !meeting.isChampionshipMeeting ? (
        <Badge tone="warning">Playoff</Badge>
      ) : null}
    </div>
  );
}

export function H2hMeetingsCard({
  meetings,
  nameA,
  nameB,
}: {
  meetings: H2hMeetingDto[];
  nameA: string;
  nameB: string;
}) {
  const [page, setPage] = useState(1);
  const ordered = [...meetings].toReversed();
  const pageCount = Math.max(1, Math.ceil(ordered.length / MEETINGS_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * MEETINGS_PAGE_SIZE;
  const slice = ordered.slice(start, start + MEETINGS_PAGE_SIZE);

  if (ordered.length === 0) {
    return (
      <div className="pt-4">
        <EmptyState title="No meetings yet" description="These managers have not played each other." />
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-2">
      <ul className="divide-y divide-(--border) sm:hidden">
        {slice.map((meeting) => (
          <li key={meetingKey(meeting)}>
            <MeetingCard meeting={meeting} nameA={nameA} nameB={nameB} />
          </li>
        ))}
      </ul>
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <caption className="sr-only">Meetings</caption>
        <thead>
          <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            <th className="pb-1 font-semibold" scope="col">
              When
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Score
            </th>
            <th className="pb-1 font-semibold" scope="col">
              Result
            </th>
            <th className="pb-1 text-right font-semibold" scope="col">
              Stage
            </th>
          </tr>
        </thead>
        <tbody>
          {slice.map((meeting) => (
            <MeetingTableRow
              key={meetingKey(meeting)}
              meeting={meeting}
              nameA={nameA}
              nameB={nameB}
            />
          ))}
        </tbody>
      </table>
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

function MeetingCard({
  meeting,
  nameA,
  nameB,
}: {
  meeting: H2hMeetingDto;
  nameA: string;
  nameB: string;
}) {
  return (
    <Link
      to={meeting.evidencePath}
      className="-mx-4 grid grid-cols-2 gap-x-3 gap-y-2 px-4 py-3 hover:bg-(--surface-elevated)"
    >
      <div className="min-w-0">
        <p className="font-display text-lg font-semibold tabular-nums text-(--text-primary)">
          {meeting.season ?? "?"} · W{meeting.week}
        </p>
        <p className="truncate text-xs text-(--text-secondary)">
          {nameA} {meeting.managerAScore.toFixed(1)} – {meeting.managerBScore.toFixed(1)} {nameB}
        </p>
      </div>
      <div className="justify-self-end">
        <MeetingBadges meeting={meeting} />
      </div>
      <p className={outcomeClass(meeting.outcomeForA)}>
        {outcomeLabel(meeting.outcomeForA, nameA)}
      </p>
    </Link>
  );
}

function MeetingTableRow({
  meeting,
  nameA,
  nameB,
}: {
  meeting: H2hMeetingDto;
  nameA: string;
  nameB: string;
}) {
  return (
    <tr className="relative border-t border-(--border) hover:bg-(--surface-elevated)">
      <th className="py-3 pr-3 align-middle font-normal" scope="row">
        <Link to={meeting.evidencePath} className="after:absolute after:inset-0">
          <p className="font-display font-semibold tabular-nums text-(--text-primary)">
            {meeting.season ?? "?"} · W{meeting.week}
          </p>
        </Link>
      </th>
      <td className="py-3 pr-3 align-middle font-mono text-sm font-semibold tabular-nums text-(--text-primary)">
        {meeting.managerAScore.toFixed(1)} – {meeting.managerBScore.toFixed(1)}
        <span className="mt-0.5 block text-xs font-normal text-(--text-secondary)">
          {nameA} vs {nameB}
        </span>
      </td>
      <td className={`py-3 pr-3 align-middle text-sm font-semibold ${outcomeClass(meeting.outcomeForA)}`}>
        {outcomeLabel(meeting.outcomeForA, nameA)}
      </td>
      <td className="py-3 align-middle text-right">
        <MeetingBadges meeting={meeting} />
      </td>
    </tr>
  );
}
