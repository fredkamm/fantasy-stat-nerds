import { useParams } from "react-router";
import { ManagerDirectoryCard } from "../../components/league/ManagerDirectoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { pinFocusManager, readFocusUserId } from "../../lib/discovery/focusUser";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";
import { includeInMemberDirectory } from "../../../shared/domain/membership";
import type { DirectoryManagerCard } from "../../../shared/api/overview";

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();
  const focusUserId = readFocusUserId();

  if (loading && !overview) {
    return <LoadingState label="Loading members" />;
  }

  if (error) {
    return (
      <ErrorState title="Couldn’t load members" message={error} onRetry={reload} />
    );
  }

  if (!overview) {
    return <EmptyState title="No members" description="This league has no managers to list." />;
  }

  const managers = overview.managers;
  const warnings = overview.warnings;
  const listed = managers.filter((m) =>
    includeInMemberDirectory({
      membershipStatus: m.membershipStatus,
      primarySeasons: m.seasons,
    }),
  );
  const current = pinFocusManager(
    listed.filter((m) => m.membershipStatus === "current"),
    focusUserId,
  );
  const former = pinFocusManager(
    listed.filter((m) => m.membershipStatus === "former"),
    focusUserId,
  );

  return (
    <div className="space-y-8">
      <SectionHeader title="Leaguemates" />

      {warnings.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-(--warning)">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      <MemberSection title={`Current (${current.length})`} managers={current} leagueId={leagueId} empty="No current members." />
      <MemberSection title={`Alumni (${former.length})`} managers={former} leagueId={leagueId} empty="No alumni." />
    </div>
  );
}

function MemberSection({
  title,
  managers,
  leagueId,
  empty,
}: {
  title: string;
  managers: DirectoryManagerCard[];
  leagueId: string;
  empty: string;
}) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-(--text-primary)">{title}</h3>
      {managers.length === 0 ? (
        <p className="text-sm text-(--text-secondary)">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {managers.map((manager) => (
            <li key={manager.managerId}>
              <ManagerDirectoryCard manager={manager} leagueId={leagueId} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
