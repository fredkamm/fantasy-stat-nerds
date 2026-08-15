import { Navigate, useParams, useSearchParams } from "react-router";
import type { LeagueOverviewResponse } from "../../../shared/api/overview";
import { OverviewHistory } from "../../components/league/OverviewHistory";
import { OverviewRivalries } from "../../components/league/OverviewRivalries";
import { Badge } from "../../components/ui/Badge";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { Tabs } from "../../components/ui/Tabs";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

type OverviewTab = "history" | "rivalries";

function parseOverviewTab(raw: string | null): OverviewTab {
  if (raw === "rivalries") return raw;
  return "history";
}

export function LeagueOverviewPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();

  return (
    <div className="space-y-8">
      {loading ? <LoadingState label="Loading overview" /> : null}

      {error ? (
        <ErrorState title="Couldn't load overview" message={error} onRetry={reload} />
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
  const [searchParams, setSearchParams] = useSearchParams();
  if (searchParams.get("tab") === "seasons") {
    return <Navigate to={`/leagues/${leagueId}/seasons`} replace />;
  }
  const activeTab = parseOverviewTab(searchParams.get("tab"));

  function setTab(id: string) {
    const next = parseOverviewTab(id);
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "history") params.delete("tab");
        else params.set("tab", next);
        return params;
      },
      { replace: true },
    );
  }

  return (
    <div className="space-y-6">
      {overview.warnings.length > 0 ? (
        <ul className="space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--warning) bg-(--surface) px-4 py-3 text-sm text-(--warning)">
          {overview.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      {overview.partialData ? <Badge tone="warning">Partial history</Badge> : null}

      <Tabs
        label="League overview sections"
        value={activeTab}
        onChange={setTab}
        items={[
          {
            id: "history",
            label: "History",
            panel: <OverviewHistory overview={overview} leagueId={leagueId} />,
          },
          {
            id: "rivalries",
            label: "Rivalries",
            panel: <OverviewRivalries overview={overview} leagueId={leagueId} />,
          },
        ]}
      />
    </div>
  );
}
