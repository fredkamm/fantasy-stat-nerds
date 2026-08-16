import { useEffect, useState } from "react";
import { CalendarDays, Flame, Scale } from "lucide-react";
import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hManagerOption, H2hMeetingDto, H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { Pagination } from "../ui/Pagination";
import { H2hVersusHero, type H2hVersusSide } from "./H2hVersusHero";
import { ManagerStatRail } from "./ManagerStatRail";

type CardId = "meetings" | "notables" | "score";

const MEETINGS_PAGE_SIZE = 15;

export function H2hSeriesPanel({
  leagueId,
  managerA,
  managerB,
  cards,
}: {
  leagueId: string;
  managerA: string;
  managerB: string;
  cards: Map<string, DirectoryManagerCard>;
}) {
  const [data, setData] = useState<H2hSeriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openCard, setOpenCard] = useState<CardId | null>("meetings");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const series = await fetchH2hSeries(leagueId, managerA, managerB);
        if (!cancelled) setData(series);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Could not load series.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, managerA, managerB]);

  if (loading) return <LoadingState label="Loading series" />;
  if (error) return <ErrorState title="Series failed" message={error} />;
  if (!data) return null;

  const nameA = managerLabel(data.managerA);
  const nameB = managerLabel(data.managerB);
  const h2hMeetings = data.meetings.filter((meeting) => meeting.stage === "regular");
  const h2hPointsA = h2hMeetings.reduce((sum, meeting) => sum + meeting.managerAScore, 0);
  const h2hPointsB = h2hMeetings.reduce((sum, meeting) => sum + meeting.managerBScore, 0);
  const h2hPointDiff = h2hPointsA - h2hPointsB;
  const h2hDecided =
    data.regularSeason.record.wins +
    data.regularSeason.record.losses +
    data.regularSeason.record.ties;
  const h2hWinPct =
    h2hDecided > 0
      ? (data.regularSeason.record.wins + 0.5 * data.regularSeason.record.ties) / h2hDecided
      : null;

  function toggle(id: CardId) {
    setOpenCard((current) => (current === id ? null : id));
  }

  const latest = data.series.mostRecent;
  const meetingsPreview = latest
    ? `${latest.season ?? "?"} · W${latest.week}`
    : "No meetings yet.";

  return (
    <section className="space-y-6">
      <H2hVersusHero
        managerA={toVersusSide(data.managerA, cards.get(data.managerA.managerId))}
        managerB={toVersusSide(data.managerB, cards.get(data.managerB.managerId))}
        winsForA={data.overall.winsForA}
        winsForB={data.overall.winsForB}
        ties={data.overall.ties}
        rivalry={data.rivalry}
      />

      <ManagerStatRail
        items={[
          {
            label: "H2H",
            value: formatRecord(data.regularSeason.record),
          },
          { label: "Win%", value: formatPct(h2hWinPct) },
          {
            label: "Points",
            value: `${h2hPointDiff > 0 ? "+" : ""}${h2hPointDiff.toFixed(1)}`,
          },
          {
            label: "Playoffs",
            value: formatRecord(data.playoffs.record),
          },
          { label: "Streak", value: data.series.currentStreakForA ?? "—" },
        ]}
      />

      <div className="flex flex-col gap-2">
        <CollapsibleCard
          id="meetings"
          title="All meetings"
          icon={CalendarDays}
          iconTone="accent"
          open={openCard === "meetings"}
          onToggle={() => toggle("meetings")}
          preview={meetingsPreview}
          subtitle={countLabel(data.meetings.length, "game")}
        >
          <MeetingsCard
            key={`${data.managerA.managerId}-${data.managerB.managerId}`}
            meetings={data.meetings}
            nameA={nameA}
            nameB={nameB}
          />
        </CollapsibleCard>
        <CollapsibleCard
          id="notables"
          title="Notable games"
          icon={Flame}
          iconTone="warning"
          open={openCard === "notables"}
          onToggle={() => toggle("notables")}
          preview={notablePreview(data, nameA, nameB)}
          subtitle="Closest, blowouts, and shootouts"
        >
          <NotablesCard data={data} nameA={nameA} nameB={nameB} />
        </CollapsibleCard>
        <CollapsibleCard
          id="score"
          title="Rivalry score"
          icon={Scale}
          iconTone="info"
          open={openCard === "score"}
          onToggle={() => toggle("score")}
          preview={data.rivalry.label}
          subtitle="How this series is classified"
        >
          <RivalryScoreCard rivalry={data.rivalry} />
        </CollapsibleCard>
      </div>
    </section>
  );
}

function MeetingsCard({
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

function MeetingBadges({ meeting }: { meeting: H2hMeetingDto }) {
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

function NotablesCard({
  data,
  nameA,
  nameB,
}: {
  data: H2hSeriesResponse;
  nameA: string;
  nameB: string;
}) {
  type NotableRow = {
    label: string;
    meeting: H2hMeetingDto;
    stat: string;
    tone: "accent" | "success" | "danger" | "warning";
    newRow?: boolean;
  };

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
  row: {
    label: string;
    meeting: H2hMeetingDto;
    stat: string;
    tone: "accent" | "success" | "danger" | "warning";
  };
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

function RivalryScoreCard({ rivalry }: { rivalry: H2hSeriesResponse["rivalry"] }) {
  return (
    <div className="space-y-3 pt-4">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            Weighted score
          </dt>
          <dd className="font-mono text-lg font-semibold tabular-nums text-(--text-primary)">
            {rivalry.weightedScore.toFixed(2)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
            Min meetings
          </dt>
          <dd className="font-mono text-lg font-semibold tabular-nums text-(--text-primary)">
            {rivalry.minMeetings}
          </dd>
        </div>
      </dl>
      <ul className="list-disc space-y-1 pl-5 text-sm text-(--text-secondary)">
        {rivalry.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}

function notablePreview(data: H2hSeriesResponse, nameA: string, nameB: string): string {
  const meeting = data.series.closestGame ?? data.series.mostRecent;
  if (!meeting) return "No notable games yet.";
  return `${nameA} ${meeting.managerAScore.toFixed(1)} – ${meeting.managerBScore.toFixed(1)} ${nameB}`;
}

function meetingKey(meeting: H2hMeetingDto): string {
  return `${meeting.leagueSeasonId}-${meeting.week}-${meeting.managerAScore}-${meeting.managerBScore}`;
}

function outcomeLabel(outcome: H2hMeetingDto["outcomeForA"], nameA: string): string {
  if (outcome === "win") return `${nameA} win`;
  if (outcome === "loss") return `${nameA} loss`;
  return "Tie";
}

function outcomeClass(outcome: H2hMeetingDto["outcomeForA"]): string {
  if (outcome === "win") return "text-(--success)";
  if (outcome === "loss") return "text-(--danger)";
  return "text-(--text-primary)";
}

function toVersusSide(
  option: H2hManagerOption,
  card: DirectoryManagerCard | undefined,
): H2hVersusSide {
  return {
    ...option,
    avatarUrl: card?.avatarUrl ?? null,
    teamName: card?.teamName ?? null,
  };
}
