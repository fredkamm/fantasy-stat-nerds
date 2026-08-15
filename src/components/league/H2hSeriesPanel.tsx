import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { H2hSeriesResponse } from "../../../shared/api/h2h";
import { fetchH2hSeries, H2hApiError } from "../../lib/api/h2h";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatPct, formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { StatCard } from "../ui/StatCard";

function meetingLine(
  meeting: NonNullable<H2hSeriesResponse["series"]["closestGame"]>,
  nameA: string,
  nameB: string,
): string {
  return `${meeting.season ?? "?"} W${meeting.week}: ${nameA} ${meeting.managerAScore.toFixed(1)} – ${meeting.managerBScore.toFixed(1)} ${nameB}`;
}

export function H2hSeriesPanel({
  leagueId,
  managerA,
  managerB,
}: {
  leagueId: string;
  managerA: string;
  managerB: string;
}) {
  const [data, setData] = useState<H2hSeriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-xl font-semibold">
          {nameA} vs {nameB}
        </h3>
        <Badge tone={data.rivalry.qualifies ? "accent" : "neutral"}>{data.rivalry.label}</Badge>
        <Badge>Score {data.rivalry.weightedScore.toFixed(2)}</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Overall"
          value={formatRecord(data.overall.winsForA, data.overall.winsForB, data.overall.ties)}
          detail={`${data.overall.meetings} meetings · ${formatPct(data.overall.winPercentageForA)} for ${nameA}`}
        />
        <StatCard
          label="Points"
          value={data.overall.pointDifferentialForA.toFixed(1)}
          detail={`${data.overall.pointsForA.toFixed(1)} – ${data.overall.pointsForB.toFixed(1)}`}
        />
        <StatCard
          label="Regular season"
          value={formatRecord(
            data.regularSeason.record.wins,
            data.regularSeason.record.losses,
            data.regularSeason.record.ties,
          )}
          detail={`${data.regularSeason.meetings} meetings`}
        />
        <StatCard
          label="Playoffs"
          value={formatRecord(
            data.playoffs.record.wins,
            data.playoffs.record.losses,
            data.playoffs.record.ties,
          )}
          detail={`${data.playoffs.meetings} meetings · ${data.playoffs.championshipMeetings} championship`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Current streak" value={data.series.currentStreakForA ?? "—"} />
        <StatCard
          label="Longest win streaks"
          value={`${nameA} ${data.series.longestWinStreakForA}`}
          detail={`${nameB} ${data.series.longestWinStreakForB}`}
        />
        <StatCard
          label="Most recent"
          value={
            data.series.mostRecent
              ? `W${data.series.mostRecent.week} ${data.series.mostRecent.season ?? ""}`
              : "—"
          }
        />
      </div>

      <div className="space-y-2 rounded-md border border-(--border) bg-(--surface) p-4 text-sm">
        <h4 className="font-semibold">Why this classification</h4>
        <ul className="list-disc space-y-1 pl-5 text-(--text-secondary)">
          {data.rivalry.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>

      <div className="space-y-2 text-sm">
        <h4 className="font-semibold">Series notables</h4>
        <ul className="space-y-1 text-(--text-secondary)">
          {data.series.closestGame ? (
            <li>
              Closest:{" "}
              <Link className="font-medium" to={data.series.closestGame.evidencePath}>
                {meetingLine(data.series.closestGame, nameA, nameB)}
              </Link>
            </li>
          ) : null}
          {data.series.biggestWinForA ? (
            <li>
              Biggest {nameA} win:{" "}
              <Link className="font-medium" to={data.series.biggestWinForA.evidencePath}>
                {meetingLine(data.series.biggestWinForA, nameA, nameB)}
              </Link>
            </li>
          ) : null}
          {data.series.biggestWinForB ? (
            <li>
              Biggest {nameB} win:{" "}
              <Link className="font-medium" to={data.series.biggestWinForB.evidencePath}>
                {meetingLine(data.series.biggestWinForB, nameA, nameB)}
              </Link>
            </li>
          ) : null}
          {data.series.highestCombined ? (
            <li>
              Highest combined:{" "}
              <Link className="font-medium" to={data.series.highestCombined.evidencePath}>
                {meetingLine(data.series.highestCombined, nameA, nameB)}
              </Link>
            </li>
          ) : null}
        </ul>
      </div>

      <div className="space-y-2">
        <h4 className="font-semibold">Chronological meetings</h4>
        {data.meetings.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No meetings yet.</p>
        ) : (
          <ol className="space-y-2">
            {data.meetings.map((meeting) => (
              <li
                key={`${meeting.leagueSeasonId}-${meeting.week}-${meeting.managerAScore}`}
                className="rounded-md border border-(--border) bg-(--surface) px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={meeting.evidencePath} className="font-medium">
                    {meeting.season ?? "?"} · Week {meeting.week}
                  </Link>
                  <div className="flex flex-wrap gap-1">
                    <Badge>{meeting.stage}</Badge>
                    {meeting.isChampionshipMeeting ? (
                      <Badge tone="accent">Championship</Badge>
                    ) : null}
                    {meeting.isEliminationMeeting && !meeting.isChampionshipMeeting ? (
                      <Badge tone="warning">Playoff</Badge>
                    ) : null}
                  </div>
                </div>
                <p className="text-(--text-secondary)">
                  {nameA} {meeting.managerAScore.toFixed(1)} – {meeting.managerBScore.toFixed(1)}{" "}
                  {nameB} · {meeting.outcomeForA}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
