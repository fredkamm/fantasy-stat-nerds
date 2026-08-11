import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { ManagerDirectoryCard } from "../../components/league/ManagerDirectoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { fetchLeagueOverview, OverviewApiError } from "../../lib/api/overview";

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const [managers, setManagers] = useState<DirectoryManagerCard[] | null>(null);
  const [vacantCount, setVacantCount] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const overview = await fetchLeagueOverview(leagueId);
        if (!cancelled) {
          setManagers(overview.managers);
          setVacantCount(overview.vacantRosters.length);
          setWarnings(overview.warnings);
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof OverviewApiError ? err.message : "Could not resolve leaguemates.",
        );
        setManagers(null);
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

  if (loading) {
    return <LoadingState label="Resolving leaguemates" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Leaguemates failed"
        message={error}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  if (!managers) {
    return (
      <EmptyState
        title="Membership unavailable"
        description="League member data could not be assembled for this overview request."
      />
    );
  }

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

      {vacantCount > 0 ? (
        <EmptyState
          title={`${vacantCount} vacant roster(s)`}
          description="These roster slots have no resolvable owner_id. Franchise history is preserved without inventing a person."
        />
      ) : null}
    </div>
  );
}
