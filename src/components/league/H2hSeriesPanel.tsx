import { useEffect, useState } from "react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { managerLabel } from "../../lib/format/managerLabel";
import {
  formatPct,
  formatRecord,
  formatSigned,
  recordGames,
} from "../../lib/format/record";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { ChipToggleGroup } from "../ui/ChipToggleGroup";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import type { SelectOption } from "../ui/Select";
import type { ManagerStatRailItem } from "./ManagerStatRail";
import { H2hMeetingsCard } from "./H2hMeetingsCard";
import { H2hNotablesCard } from "./H2hNotablesCard";
import { H2hRivalryScoreCard } from "./H2hRivalryScoreCard";
import { H2hVersusHero } from "./H2hVersusHero";

type SectionId = "meetings" | "notables" | "score";

const SECTION_OPTIONS: Array<{ value: SectionId; label: string }> = [
  { value: "meetings", label: "Meetings" },
  { value: "notables", label: "Notables" },
  { value: "score", label: "Rivalry score" },
];

export function H2hSeriesPanel({
  leagueId,
  managerA,
  managerB,
  cards,
  selectOptions,
  onChangeA,
  onChangeB,
  onSwap,
}: {
  leagueId: string;
  managerA: string;
  managerB: string;
  cards: Map<string, DirectoryManagerCard>;
  selectOptions: SelectOption[];
  onChangeA: (value: string) => void;
  onChangeB: (value: string) => void;
  onSwap: () => void;
}) {
  const [data, setData] = useState<H2hSeriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<SectionId>("meetings");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setData(null);
      setSection("meetings");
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

  const nameA = data ? managerLabel(data.managerA) : "";
  const nameB = data ? managerLabel(data.managerB) : "";

  return (
    <section className="space-y-4">
      <H2hVersusHero
        managerA={versusSideFromCard(managerA, cards)}
        managerB={versusSideFromCard(managerB, cards)}
        managerAId={managerA}
        managerBId={managerB}
        options={selectOptions}
        onChangeA={onChangeA}
        onChangeB={onChangeB}
        onSwap={onSwap}
        winsForA={data?.overall.winsForA}
        winsForB={data?.overall.winsForB}
        ties={data?.overall.ties}
        rivalry={data?.rivalry ?? null}
      />

      {loading ? <LoadingState label="Loading series" /> : null}
      {error ? <ErrorState title="Series failed" message={error} /> : null}

      {data && !loading ? (
        <>
          <SeriesStatStrip items={seriesStatItems(data)} />

          <ChipToggleGroup
            label="Matchup sections"
            variant="chips"
            edgeFade
            value={section}
            onChange={setSection}
            options={SECTION_OPTIONS}
          />

          {section === "meetings" ? (
            <H2hMeetingsCard
              key={`${data.managerA.managerId}-${data.managerB.managerId}`}
              meetings={data.meetings}
              nameA={nameA}
              nameB={nameB}
            />
          ) : null}
          {section === "notables" ? (
            <H2hNotablesCard data={data} nameA={nameA} nameB={nameB} />
          ) : null}
          {section === "score" ? <H2hRivalryScoreCard rivalry={data.rivalry} /> : null}
        </>
      ) : null}
    </section>
  );
}

function SeriesStatStrip({ items }: { items: ManagerStatRailItem[] }) {
  return (
    <div
      role="region"
      aria-label="Series"
      className="min-w-0 scrollbar-none overflow-x-auto mask-[linear-gradient(90deg,#000_0%,#000_calc(100%-1.25rem),transparent)]"
    >
      <dl className="flex w-max gap-2 pr-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-w-18 flex-col gap-0.5 rounded-lg border border-(--border) bg-(--surface) px-3 py-2"
          >
            <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {item.label}
            </dt>
            <dd className="font-stat text-sm font-semibold whitespace-nowrap text-(--text-primary)">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function seriesStatItems(data: H2hSeriesResponse): ManagerStatRailItem[] {
  const meetings = data.meetings.filter((meeting) => meeting.stage === "regular");
  const pointDiff = meetings.reduce(
    (sum, meeting) => sum + (meeting.managerAScore - meeting.managerBScore),
    0,
  );
  const decided = recordGames(data.regularSeason.record);
  const winPct =
    decided > 0
      ? (data.regularSeason.record.wins + 0.5 * data.regularSeason.record.ties) / decided
      : null;

  return [
    { label: "H2H", value: formatRecord(data.regularSeason.record) },
    { label: "Win%", value: formatPct(winPct) },
    {
      label: "Margin",
      value: formatSigned(meetings.length > 0 ? pointDiff / meetings.length : null),
    },
    { label: "Points", value: formatSigned(pointDiff) },
    { label: "Playoffs", value: formatRecord(data.playoffs.record) },
    { label: "Streak", value: data.series.currentStreakForA ?? "—" },
  ];
}
