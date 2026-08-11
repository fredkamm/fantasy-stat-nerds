import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type {
  H2hBoardResponse,
  H2hBoardSort,
  H2hCompareResponse,
  H2hManagerOption,
  H2hSeriesResponse,
} from "../../../shared/api/h2h";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { Select } from "../../components/ui/Select";
import { StatCard } from "../../components/ui/StatCard";
import {
  fetchH2hBoard,
  fetchH2hCompare,
  fetchH2hSeries,
  H2hApiError,
} from "../../lib/api/h2h";
import { fetchLeagueOverview, OverviewApiError } from "../../lib/api/overview";

function labelOf(manager: H2hManagerOption): string {
  return manager.displayName || manager.username || manager.managerId;
}

function formatRecord(wins: number, losses: number, ties: number): string {
  if (ties > 0) return `${wins}-${losses}-${ties}`;
  return `${wins}-${losses}`;
}

function formatPct(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 1000) / 10}%`;
}

function meetingLine(
  meeting: NonNullable<H2hSeriesResponse["series"]["closestGame"]>,
  nameA: string,
  nameB: string,
): string {
  return `${meeting.season ?? "?"} W${meeting.week}: ${nameA} ${meeting.managerAScore.toFixed(1)} – ${meeting.managerBScore.toFixed(1)} ${nameB}`;
}

export function HeadToHeadPage() {
  const { leagueId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [managers, setManagers] = useState<H2hManagerOption[]>([]);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const managerA = searchParams.get("managerA") ?? "";
  const managerB = searchParams.get("managerB") ?? "";
  const boardFocus = searchParams.get("board") ?? managerA;
  const boardSort = (searchParams.get("sort") as H2hBoardSort) || "strongest_rivalry";

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setBootstrapping(true);
      setBootstrapError(null);
      try {
        const overview = await fetchLeagueOverview(leagueId);
        if (cancelled) return;
        const options: H2hManagerOption[] = overview.managers.map((m) => ({
          managerId: m.managerId,
          displayName: m.displayName,
          username: m.username,
          membershipStatus: m.membershipStatus,
        }));
        setManagers(options);
        if (!searchParams.get("managerA") && options[0]) {
          const next = new URLSearchParams(searchParams);
          next.set("managerA", options[0].managerId);
          if (options[1]) next.set("managerB", options[1].managerId);
          next.set("board", options[0].managerId);
          setSearchParams(next, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setBootstrapError(
            err instanceof OverviewApiError
              ? err.message
              : "Could not load league managers.",
          );
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    }
    if (leagueId) void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bootstrap once per league
  }, [leagueId]);

  const selectOptions = useMemo(
    () =>
      managers.map((m) => ({
        value: m.managerId,
        label: `${labelOf(m)}${m.membershipStatus === "former" ? " (alumni)" : ""}`,
      })),
    [managers],
  );

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  if (bootstrapping) return <LoadingState label="Loading H2H managers" />;
  if (bootstrapError) {
    return <ErrorState title="H2H unavailable" message={bootstrapError} />;
  }
  if (managers.length < 2) {
    return (
      <EmptyState
        title="Not enough managers"
        description="Need at least two managers in this league history for head-to-head."
      />
    );
  }

  return (
    <div className="space-y-10">
      <SectionHeader
        title="Head-to-head / Rivalries"
        description="League-scoped series only. Rivalry score rewards competitiveness and playoff stakes — not just volume."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Manager A"
          value={managerA}
          onChange={(event) => updateParam("managerA", event.target.value)}
          options={selectOptions}
        />
        <Select
          label="Manager B"
          value={managerB}
          onChange={(event) => updateParam("managerB", event.target.value)}
          options={selectOptions}
        />
      </div>

      {managerA && managerB && managerA !== managerB ? (
        <SeriesPanel leagueId={leagueId} managerA={managerA} managerB={managerB} />
      ) : (
        <EmptyState
          title="Pick two managers"
          description="Choose Manager A and Manager B to load the series."
        />
      )}

      <BoardPanel
        leagueId={leagueId}
        managers={managers}
        focusId={boardFocus || managerA}
        sort={boardSort}
        onFocusChange={(value) => updateParam("board", value)}
        onSortChange={(value) => updateParam("sort", value)}
        onSelectOpponent={(opponentId) => {
          const next = new URLSearchParams(searchParams);
          next.set("managerA", boardFocus || managerA);
          next.set("managerB", opponentId);
          setSearchParams(next);
        }}
      />

      <ComparePanel leagueId={leagueId} managers={managers} />
    </div>
  );
}

function SeriesPanel({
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

  const nameA = labelOf(data.managerA);
  const nameB = labelOf(data.managerB);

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
          <p className="text-sm text-(--text-secondary)">No countable meetings yet.</p>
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
                    {meeting.isChampionshipMeeting ? <Badge tone="accent">Championship</Badge> : null}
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

function BoardPanel({
  leagueId,
  managers,
  focusId,
  sort,
  onFocusChange,
  onSortChange,
  onSelectOpponent,
}: {
  leagueId: string;
  managers: H2hManagerOption[];
  focusId: string;
  sort: H2hBoardSort;
  onFocusChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onSelectOpponent: (opponentId: string) => void;
}) {
  const [data, setData] = useState<H2hBoardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!focusId) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const board = await fetchH2hBoard(leagueId, focusId, sort);
        if (!cancelled) setData(board);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Could not load rivalry board.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, focusId, sort]);

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Rivalry board"
        description="Every opponent for the selected manager, ranked by the documented rivalry model."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Focus manager"
          value={focusId}
          onChange={(event) => onFocusChange(event.target.value)}
          options={managers.map((m) => ({ value: m.managerId, label: labelOf(m) }))}
        />
        <Select
          label="Sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value)}
          options={[
            { value: "strongest_rivalry", label: "Strongest rivalry" },
            { value: "closest_record", label: "Closest record" },
            { value: "most_meetings", label: "Most meetings" },
            { value: "most_playoff_meetings", label: "Most playoff meetings" },
            { value: "largest_advantage", label: "Largest advantage" },
          ]}
        />
      </div>

      {loading ? <LoadingState label="Loading rivalry board" /> : null}
      {error ? <ErrorState title="Board failed" message={error} /> : null}

      {data && !loading ? (
        data.rows.length === 0 ? (
          <EmptyState title="No opponents" description="No countable H2H series for this manager." />
        ) : (
          <ul className="space-y-2">
            {data.rows.map((row) => (
              <li key={row.opponent.managerId}>
                <button
                  type="button"
                  onClick={() => onSelectOpponent(row.opponent.managerId)}
                  className="w-full rounded-md border border-(--border) bg-(--surface) px-4 py-3 text-left hover:bg-(--surface-elevated)"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{labelOf(row.opponent)}</span>
                    <Badge tone={row.rivalry.qualifies ? "accent" : "neutral"}>
                      {row.rivalry.label}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-(--text-secondary)">
                    {formatRecord(row.wins, row.losses, row.ties)} · {row.meetings} games ·
                    playoffs {formatRecord(row.playoffRecord.wins, row.playoffRecord.losses, row.playoffRecord.ties)}{" "}
                    · streak {row.currentStreak ?? "—"} · score{" "}
                    {row.rivalry.weightedScore.toFixed(2)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </section>
  );
}

function ComparePanel({
  leagueId,
  managers,
}: {
  leagueId: string;
  managers: H2hManagerOption[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<H2hCompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(managerId: string) {
    setSelected((current) => {
      if (current.includes(managerId)) return current.filter((id) => id !== managerId);
      if (current.length >= 4) return current;
      return [...current, managerId];
    });
  }

  useEffect(() => {
    if (selected.length < 2) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const compare = await fetchH2hCompare(leagueId, selected);
        if (!cancelled) setData(compare);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Compare failed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, selected]);

  const showCompare = selected.length >= 2;

  return (
    <section className="space-y-4">
      <SectionHeader
        title="Optional multi-manager compare"
        description="High-level career stats only — the core experience stays two-manager H2H."
      />
      <div className="flex flex-wrap gap-2">
        {managers.map((manager) => {
          const active = selected.includes(manager.managerId);
          return (
            <button
              key={manager.managerId}
              type="button"
              onClick={() => toggle(manager.managerId)}
              className={
                active
                  ? "rounded-md bg-(--accent-soft) px-3 py-2 text-sm font-medium text-(--accent)"
                  : "rounded-md border border-(--border) px-3 py-2 text-sm"
              }
            >
              {labelOf(manager)}
            </button>
          );
        })}
      </div>
      {showCompare && loading ? <LoadingState label="Comparing" /> : null}
      {showCompare && error ? <ErrorState title="Compare failed" message={error} /> : null}
      {showCompare && data ? (
        <div className="overflow-x-auto rounded-lg border border-(--border)">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-(--border) text-(--text-secondary)">
              <tr>
                <th className="px-3 py-2">Manager</th>
                <th className="px-3 py-2">Record</th>
                <th className="px-3 py-2">Win%</th>
                <th className="px-3 py-2">PF</th>
                <th className="px-3 py-2">PPG</th>
                <th className="px-3 py-2">Titles</th>
              </tr>
            </thead>
            <tbody>
              {data.managers.map((row) => (
                <tr key={row.manager.managerId} className="border-b border-(--border)">
                  <td className="px-3 py-2 font-medium">{labelOf(row.manager)}</td>
                  <td className="px-3 py-2">
                    {formatRecord(row.wins, row.losses, row.ties)}
                  </td>
                  <td className="px-3 py-2">{formatPct(row.winningPercentage)}</td>
                  <td className="px-3 py-2">{row.pointsFor.toFixed(1)}</td>
                  <td className="px-3 py-2">
                    {row.pointsPerGame != null ? row.pointsPerGame.toFixed(1) : "—"}
                  </td>
                  <td className="px-3 py-2">{row.championships}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
