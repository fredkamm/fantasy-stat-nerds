import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { StatCard } from "../../components/ui/StatCard";
import { fetchLeagueOverview, OverviewApiError } from "../../lib/api/overview";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";

function managerLabel(
  displayName: string | null,
  username: string | null,
  managerId: string | null,
): string {
  return displayName || (username ? `@${username}` : null) || managerId || "Unknown";
}

export function LeagueOverviewPage() {
  const { league } = useLeagueSummary();
  const { leagueId = "" } = useParams();
  const [overview, setOverview] = useState<LeagueOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchLeagueOverview(leagueId);
        if (!cancelled) setOverview(result);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof OverviewApiError ? err.message : "Could not assemble league overview.",
        );
        setOverview(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!leagueId) return;
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, reloadKey]);

  return (
    <div className="space-y-8">
      <SectionHeader
        title="League overview"
        description="Historical summary from live Sleeper data for this request — not a live Sleeper dashboard clone."
      />

      <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-(--text-secondary)">Season</dt>
          <dd className="font-medium text-(--text-primary)">{league.season ?? "Unavailable"}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Status</dt>
          <dd className="font-medium text-(--text-primary)">{league.status ?? "Unavailable"}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Teams</dt>
          <dd className="font-medium text-(--text-primary)">
            {league.totalRosters ?? "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Format</dt>
          <dd className="font-medium text-(--text-primary)">
            {league.leagueType ?? "Unavailable"}
          </dd>
        </div>
      </dl>

      {loading ? <LoadingState label="Assembling league overview" /> : null}

      {error ? (
        <ErrorState
          title="Overview failed"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      ) : null}

      {!loading && !error && overview ? (
        <OverviewBody overview={overview} leagueId={leagueId} />
      ) : null}
    </div>
  );
}

function OverviewBody({
  overview,
  leagueId,
}: {
  overview: LeagueOverviewResponse;
  leagueId: string;
}) {
  const champion = overview.latestChampion;

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Seasons tracked" value={String(overview.seasonsTracked)} />
        <StatCard
          label="Current members"
          value={String(overview.membershipCounts.current)}
          detail={`${overview.membershipCounts.former} alumni`}
        />
        <StatCard
          label="Historical matchups"
          value={String(overview.totalHistoricalMatchups)}
          detail={
            overview.analyticsAvailable ? "Countable completed games" : "No scored games yet"
          }
        />
        <StatCard
          label="Playoff seasons"
          value={String(overview.playoffHistory.seasonsWithPlayoffs)}
          detail={`${overview.playoffHistory.totalPlayoffGames} bracket games`}
        />
      </div>

      <section className="space-y-2">
        <h3 className="font-semibold text-(--text-primary)">Latest completed champion</h3>
        {champion?.managerId ? (
          <p className="text-(--text-secondary)">
            {managerLabel(champion.displayName, champion.username, champion.managerId)}
            {champion.season ? ` · ${champion.season}` : ""}
          </p>
        ) : (
          <p className="text-sm text-(--text-secondary)">
            No championship could be determined from winners-bracket data yet.
          </p>
        )}
      </section>

      {overview.warnings.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
          {overview.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {overview.partialData ? (
          <Badge tone="warning">Partial history</Badge>
        ) : (
          <Badge tone="success">Complete chain</Badge>
        )}
        <Badge>
          {overview.requestSummary.uniqueKeys} unique requests ·{" "}
          {overview.requestSummary.dedupedHits} deduped
        </Badge>
      </div>

      <LeaderboardPreview
        title="Championships"
        entries={overview.leaderboards.championships}
        empty="No titles determined yet."
      />
      <LeaderboardPreview
        title="Career wins"
        entries={overview.leaderboards.careerWins}
        empty="No career wins calculated yet."
      />
      <LeaderboardPreview
        title="Playoff wins"
        entries={overview.leaderboards.playoffWins}
        empty="No playoff wins calculated yet."
      />

      <section className="space-y-3">
        <SectionHeader
          title="Top rivalries"
          description="Qualified head-to-head pairs with the most meetings."
        />
        {overview.topRivalries.length === 0 ? (
          <EmptyState
            title="No rivalries yet"
            description="Need at least two completed meetings between the same managers."
          />
        ) : (
          <ul className="space-y-3">
            {overview.topRivalries.map((rivalry) => (
              <li
                key={`${rivalry.managerAId}-${rivalry.managerBId}`}
                className="rounded-md border border-(--border) bg-(--surface) p-4 text-sm"
              >
                <p className="font-medium text-(--text-primary)">
                  {managerLabel(rivalry.displayNameA, null, rivalry.managerAId)} vs{" "}
                  {managerLabel(rivalry.displayNameB, null, rivalry.managerBId)}
                </p>
                <p className="text-(--text-secondary)">
                  {rivalry.games} games · {rivalry.winsForA}-{rivalry.winsForB}
                  {rivalry.ties > 0 ? `-${rivalry.ties}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link
          to={`/leagues/${leagueId}/h2h`}
          className="min-h-touch inline-flex items-center font-medium"
        >
          Open H2H / Rivalries
        </Link>
      </section>

      <section className="space-y-3">
        <SectionHeader
          title="Season timeline"
          description="Connected seasons via previous_league_id (newest first)."
        />
        <ol className="space-y-3">
          {overview.seasonTimeline.map((season) => (
            <li
              key={season.leagueSeasonId}
              className="rounded-md border border-(--border) bg-(--surface) p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-(--text-primary)">
                    {season.name ?? "Unnamed league"}
                  </p>
                  <p className="text-sm text-(--text-secondary)">
                    {season.season ?? "Unknown season"} · {season.totalRosters ?? "?"} teams ·{" "}
                    {season.status ?? "status unknown"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {season.role === "requested" ? (
                    <Badge tone="accent">Selected</Badge>
                  ) : (
                    <Badge>Historical</Badge>
                  )}
                  {season.isCurrentSeason ? (
                    <Badge tone="success">Current NFL season</Badge>
                  ) : null}
                </div>
              </div>
              <p className="mt-2 text-sm text-(--text-secondary)">
                {season.memberCount != null ? `${season.memberCount} members` : "members n/a"}
                {season.matchupWeekCount != null
                  ? ` · ${season.matchupWeekCount} matchup weeks`
                  : ""}
                {season.winnersBracketGames != null
                  ? ` · ${season.winnersBracketGames} winners-bracket games`
                  : ""}
              </p>
              {season.season ? (
                <Link
                  to={`/leagues/${leagueId}/seasons/${season.season}`}
                  className="mt-2 min-h-touch inline-flex items-center text-sm font-medium"
                >
                  Season detail
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <p className="text-sm text-(--text-secondary)">
        <Link to={`/leagues/${leagueId}/members`} className="font-medium">
          Browse current leaguemates and alumni
        </Link>
      </p>
    </div>
  );
}

function LeaderboardPreview({
  title,
  entries,
  empty,
}: {
  title: string;
  entries: LeagueOverviewResponse["leaderboards"]["championships"];
  empty: string;
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold text-(--text-primary)">{title}</h3>
      {entries.length === 0 || entries.every((e) => e.value === 0) ? (
        <p className="text-sm text-(--text-secondary)">{empty}</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {entries
            .filter((entry) => entry.value > 0)
            .map((entry, index) => (
              <li key={entry.managerId} className="flex justify-between gap-3">
                <span>
                  {index + 1}.{" "}
                  {managerLabel(entry.displayName, entry.username, entry.managerId)}
                </span>
                <span className="font-medium">{entry.value}</span>
              </li>
            ))}
        </ol>
      )}
    </section>
  );
}
