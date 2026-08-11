import { EmptyState } from "../../components/ui/EmptyState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";

export function LeagueOverviewPage() {
  const { league, historyImport } = useLeagueSummary();

  return (
    <div className="space-y-6">
      <SectionHeader
        title="League overview"
        description="Live identity from Sleeper for this season only."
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

      <EmptyState
        title="History not imported yet"
        description={historyImport.message}
      />
    </div>
  );
}
