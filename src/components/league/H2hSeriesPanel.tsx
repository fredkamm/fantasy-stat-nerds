import { useEffect, useState } from "react";
import { CalendarDays, Flame, Scale } from "lucide-react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord, formatSigned, recordGames } from "../../lib/format/record";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import type { SelectOption } from "../ui/Select";
import { H2hMeetingsCard } from "./H2hMeetingsCard";
import { H2hNotablesCard, notablePreview } from "./H2hNotablesCard";
import { H2hRivalryScoreCard } from "./H2hRivalryScoreCard";
import { H2hVersusHero } from "./H2hVersusHero";
import { ManagerCareerStats } from "./ManagerCareerStats";

type CardId = "meetings" | "notables" | "score";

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
  const [openCard, setOpenCard] = useState<CardId | null>("meetings");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setData(null);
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
  const latest = data?.series.mostRecent;
  const meetingsPreview = latest
    ? `${latest.season ?? "?"} · W${latest.week}`
    : "No meetings yet.";

  function toggle(id: CardId) {
    setOpenCard((current) => (current === id ? null : id));
  }

  return (
    <section className="space-y-6">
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
          <ManagerCareerStats
            label="Series"
            align="center"
            items={seriesStatItems(data)}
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
              <H2hMeetingsCard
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
              <H2hNotablesCard data={data} nameA={nameA} nameB={nameB} />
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
              <H2hRivalryScoreCard rivalry={data.rivalry} />
            </CollapsibleCard>
          </div>
        </>
      ) : null}
    </section>
  );
}

function seriesStatItems(data: H2hSeriesResponse) {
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
      label: "Avg margin",
      value: formatSigned(meetings.length > 0 ? pointDiff / meetings.length : null),
    },
    { label: "Points", value: formatSigned(pointDiff) },
    { label: "Playoffs", value: formatRecord(data.playoffs.record) },
    { label: "Streak", value: data.series.currentStreakForA ?? "—" },
  ];
}
