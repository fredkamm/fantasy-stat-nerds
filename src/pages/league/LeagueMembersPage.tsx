import { useParams } from "react-router";
import { MembershipSection } from "../../components/league/MembershipSection";
import { ManagerDirectoryCard } from "../../components/league/ManagerDirectoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { pinFocusManager, readFocusUserId } from "../../lib/discovery/focusUser";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";
import { includeInMemberDirectory } from "../../../shared/domain/membership";
import { combineRecords, winningPercentage } from "../../../shared/domain/stats";
import type { DirectoryManagerCard } from "../../../shared/api/overview";

function overallRecord(manager: DirectoryManagerCard) {
  return manager.medianRecord
    ? combineRecords(manager.careerRecord, manager.medianRecord)
    : manager.careerRecord;
}

function byOverallRecord(a: DirectoryManagerCard, b: DirectoryManagerCard) {
  const recA = overallRecord(a);
  const recB = overallRecord(b);
  const pctA = winningPercentage(recA) ?? -1;
  const pctB = winningPercentage(recB) ?? -1;
  return pctB - pctA || recB.wins - recA.wins || recA.losses - recB.losses;
}

function listManagers(managers: DirectoryManagerCard[], focusUserId: string | null) {
  return pinFocusManager([...managers].sort(byOverallRecord), focusUserId);
}

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();
  const focusUserId = readFocusUserId();

  if (loading && !overview) {
    return <LoadingState label="Loading members" />;
  }

  if (error) {
    return <ErrorState title="Couldn’t load members" message={error} onRetry={reload} />;
  }

  if (!overview) {
    return (
      <EmptyState title="No members" description="This league has no managers to list." />
    );
  }

  const managers = overview.managers;
  const warnings = overview.warnings;
  const listed = managers.filter((m) =>
    includeInMemberDirectory({
      membershipStatus: m.membershipStatus,
      primarySeasons: m.seasons,
    }),
  );
  const current = listManagers(
    listed.filter((m) => m.membershipStatus === "current"),
    focusUserId,
  );
  const former = listManagers(
    listed.filter((m) => m.membershipStatus === "former"),
    focusUserId,
  );

  return (
    <div className="space-y-6">
      <WarningList warnings={warnings} />

      <MemberSection
        title="Current"
        managers={current}
        leagueId={leagueId}
        empty="No current members."
      />
      <MemberSection
        title="Alumni"
        managers={former}
        leagueId={leagueId}
        empty="No alumni."
      />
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
    <MembershipSection title={title} count={managers.length} empty={empty}>
      <ul className="shadow-soft divide-y divide-(--border) overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
        {managers.map((manager) => (
          <li key={manager.managerId}>
            <ManagerDirectoryCard manager={manager} leagueId={leagueId} />
          </li>
        ))}
      </ul>
    </MembershipSection>
  );
}
