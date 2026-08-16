import { useEffect, useState } from "react";
import { CalendarDays, Flame, Scale } from "lucide-react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hManagerOption, H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { countLabel } from "../../lib/format/count";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord } from "../../lib/format/record";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { H2hMeetingsCard } from "./H2hMeetingsCard";
import { H2hNotablesCard, notablePreview } from "./H2hNotablesCard";
import { H2hRivalryScoreCard } from "./H2hRivalryScoreCard";
import { H2hVersusHero, type H2hVersusSide } from "./H2hVersusHero";
import { ManagerStatRail } from "./ManagerStatRail";

type CardId = "meetings" | "notables" | "score";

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
          { label: "H2H", value: formatRecord(data.regularSeason.record) },
          { label: "Win%", value: formatPct(h2hWinPct) },
          {
            label: "Points",
            value: `${h2hPointDiff > 0 ? "+" : ""}${h2hPointDiff.toFixed(1)}`,
          },
          { label: "Playoffs", value: formatRecord(data.playoffs.record) },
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
    </section>
  );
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
