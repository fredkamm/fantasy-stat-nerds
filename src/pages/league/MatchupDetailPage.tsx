import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { MatchupDetailResponse } from "../../../shared/api/seasons";
import { Badge } from "../../components/ui/Badge";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { fetchMatchupDetail, SeasonsApiError } from "../../lib/api/seasons";
import { managerLabel as formatManagerLabel } from "../../lib/format/managerLabel";

function managerLabel(
  ref: {
    displayName: string | null;
    username: string | null;
    managerId: string | null;
  } | null,
): string {
  return formatManagerLabel(ref, "—");
}

export function MatchupDetailPage() {
  const {
    leagueId = "",
    season = "",
    week = "",
    matchupPairId = "",
  } = useParams();
  const [data, setData] = useState<MatchupDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const detail = await fetchMatchupDetail(
          leagueId,
          season,
          Number(week),
          Number(matchupPairId),
        );
        if (!cancelled) setData(detail);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof SeasonsApiError ? err.message : "Could not load matchup.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (leagueId && season && week && matchupPairId) void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, season, week, matchupPairId]);

  if (loading) return <LoadingState label="Loading matchup" />;
  if (error) return <ErrorState title="Matchup unavailable" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Link to={data.seasonPath} className="text-sm font-medium text-(--accent)">
          ← Season {data.season ?? data.leagueSeasonId}
        </Link>
        <SectionHeader
          title={`Week ${data.week} matchup`}
          description={`${data.stage} · ${data.kind}`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {data.playoffSignificance.isChampionshipMeeting ? (
          <Badge tone="accent">Championship</Badge>
        ) : null}
        {data.playoffSignificance.isEliminationMeeting &&
        !data.playoffSignificance.isChampionshipMeeting ? (
          <Badge tone="warning">Playoff</Badge>
        ) : null}
        {data.playoffSignificance.isConsolation ? <Badge>Consolation</Badge> : null}
        {data.countsAsGame ? <Badge tone="accent">Counts as game</Badge> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Home"
          value={managerLabel(data.home?.manager ?? null)}
          detail={
            data.home?.manager.teamName
              ? data.home.manager.teamName
              : data.home?.manager.franchiseId
                ? `Franchise ${data.home.manager.franchiseId}`
                : "—"
          }
        />
        <StatCard
          label="Away"
          value={managerLabel(data.away?.manager ?? null)}
          detail={
            data.away?.manager.teamName
              ? data.away.manager.teamName
              : data.away?.manager.franchiseId
                ? `Franchise ${data.away.manager.franchiseId}`
                : "—"
          }
        />
        <StatCard
          label="Score"
          value={`${data.home?.score != null ? data.home.score.toFixed(1) : "—"} – ${data.away?.score != null ? data.away.score.toFixed(1) : "—"}`}
          detail={data.margin != null ? `Margin ${data.margin.toFixed(1)}` : "Margin —"}
        />
        <StatCard
          label="Winner"
          value={
            data.winnerManagerId
              ? managerLabel(
                  data.home?.manager.managerId === data.winnerManagerId
                    ? data.home.manager
                    : data.away?.manager ?? null,
                )
              : data.completed
                ? "Tie"
                : "—"
          }
        />
      </div>

      {data.h2hSeries ? (
        <section className="space-y-2 rounded-md border border-(--border) bg-(--surface) p-4 text-sm">
          <h3 className="font-semibold">H2H series context</h3>
          <p className="text-(--text-secondary)">
            {data.h2hSeries.winsForA}-{data.h2hSeries.winsForB}
            {data.h2hSeries.ties > 0 ? `-${data.h2hSeries.ties}` : ""} all-time ·{" "}
            {data.h2hSeries.games} meetings · {data.h2hSeries.playoffGames} playoff
          </p>
          {data.h2hSeries.seriesPath ? (
            <Link className="font-medium text-(--accent)" to={data.h2hSeries.seriesPath}>
              Open full H2H series
            </Link>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <PlayerList title="Home players" players={data.homePlayers} />
        <PlayerList title="Away players" players={data.awayPlayers} />
      </div>
    </div>
  );
}

function PlayerList({
  title,
  players,
}: {
  title: string;
  players: MatchupDetailResponse["homePlayers"];
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {players.length === 0 ? (
        <p className="text-sm text-(--text-secondary)">
          No player scoring was included in the Sleeper matchup payload.
        </p>
      ) : (
        <ul className="space-y-1 text-sm">
          {players.map((player) => (
            <li
              key={`${player.playerId}-${player.isStarter}`}
              className="flex items-center justify-between gap-2 border-b border-(--border) py-1"
            >
              <span>
                {player.playerId}
                {player.isStarter ? (
                  <span className="ml-2 text-xs text-(--text-secondary)">starter</span>
                ) : null}
              </span>
              <span>{player.points != null ? player.points.toFixed(1) : "—"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
