import { Navigate, useParams, useSearchParams } from "react-router";
import { LeagueOverviewContent } from "../../components/league/LeagueOverviewContent";
import { Badge } from "../../components/ui/Badge";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function LeagueOverviewPage() {
  const { leagueId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const { overview, error, loading, reload } = useLeagueOverview();
  const tab = searchParams.get("tab");

  if (tab === "seasons") {
    return <Navigate to={`/leagues/${leagueId}/seasons`} replace />;
  }
  if (tab === "rivalries") {
    return <Navigate to={`/leagues/${leagueId}/h2h`} replace />;
  }

  return (
    <div className="space-y-8">
      {loading ? <LoadingState label="Loading overview" /> : null}

      {error ? (
        <ErrorState title="Couldn't load overview" message={error} onRetry={reload} />
      ) : null}

      {!loading && !error && overview ? (
        <div className="space-y-6">
          <WarningList warnings={overview.warnings} />

          {overview.partialData ? <Badge tone="warning">Partial history</Badge> : null}

          <LeagueOverviewContent overview={overview} leagueId={leagueId} />
        </div>
      ) : null}
    </div>
  );
}
