import { useParams } from "react-router";
import { ManagerDirectoryCard } from "../../components/league/ManagerDirectoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();

  if (loading) {
    return <LoadingState label="Resolving leaguemates" />;
  }

  if (error) {
    return (
      <ErrorState title="Leaguemates failed" message={error} onRetry={reload} />
    );
  }

  if (!overview) {
    return (
      <EmptyState
        title="Membership unavailable"
        description="League member data could not be assembled for this overview request."
      />
    );
  }

  const managers = overview.managers;
  const warnings = overview.warnings;
  const current = managers.filter((m) => m.membershipStatus === "current");
  const former = managers.filter((m) => m.membershipStatus === "former");

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Leaguemates"
        description="Current membership uses the latest connected season. Alumni are former owners — never mixed into current."
      />

      {warnings.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      <section className="space-y-3">
        <h3 className="font-semibold text-(--text-primary)">
          Current leaguemates ({current.length})
        </h3>
        {current.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No current primary/co-owners resolved.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {current.map((manager) => (
              <li key={manager.managerId}>
                <ManagerDirectoryCard manager={manager} leagueId={leagueId} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-(--text-primary)">
          Former leaguemates / alumni ({former.length})
        </h3>
        {former.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">No alumni in the assembled history.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {former.map((manager) => (
              <li key={manager.managerId}>
                <ManagerDirectoryCard manager={manager} leagueId={leagueId} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
