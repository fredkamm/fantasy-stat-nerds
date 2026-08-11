import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { AssembledLeagueHistoryResponse } from "../../../shared/api/history";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { DiscoveryApiError } from "../../lib/api/discovery";
import { fetchLeagueHistory } from "../../lib/api/history";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";

export function LeagueOverviewPage() {
  const { league } = useLeagueSummary();
  const { leagueId = "" } = useParams();
  const [history, setHistory] = useState<AssembledLeagueHistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchLeagueHistory(leagueId, {
          groups: ["leagueIdentityData", "settingsHistoryData", "leagueMemberData"],
        });
        if (!cancelled) setHistory(result);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DiscoveryApiError) {
          setError(err.message);
        } else {
          setError("Could not assemble league history.");
        }
        setHistory(null);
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
    <div className="space-y-6">
      <SectionHeader
        title="League overview"
        description="Live Sleeper identity plus in-memory historical season chain (not saved)."
      />

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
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

      <SectionHeader
        title="Connected seasons"
        description="Assembled via previous_league_id for this request only."
      />

      {loading ? <LoadingState label="Assembling league history" /> : null}

      {error ? (
        <ErrorState
          title="History assembly failed"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      ) : null}

      {!loading && !error && history ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">{history.seasons.length} seasons</Badge>
            {history.partialData ? <Badge tone="warning">Partial</Badge> : <Badge tone="success">Complete chain</Badge>}
            <Badge>
              {history.requestSummary.uniqueKeys} unique requests ·{" "}
              {history.requestSummary.dedupedHits} deduped
            </Badge>
          </div>

          {history.warnings.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
              {history.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}

          <ol className="space-y-3">
            {history.seasons.map((season) => (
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
                    {season.role === "requested" ? <Badge tone="accent">Selected</Badge> : <Badge>Historical</Badge>}
                    {season.isCurrentSeason ? <Badge tone="success">Current NFL season</Badge> : null}
                  </div>
                </div>
                {season.memberCount != null ? (
                  <p className="mt-2 text-sm text-(--text-secondary)">
                    {season.memberCount} members · {season.rosterCount ?? "?"} rosters
                  </p>
                ) : null}
              </li>
            ))}
          </ol>

          <EmptyState
            title="Analytics still pending"
            description="Manager/franchise resolution and calculated stats arrive in later phases. This page only assembles the runtime season chain."
          />
        </div>
      ) : null}
    </div>
  );
}
