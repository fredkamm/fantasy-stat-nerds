import { useState } from "react";
import { useParams } from "react-router";
import { MembershipSection } from "../../components/league/MembershipSection";
import { ManagerDirectoryCard } from "../../components/league/ManagerDirectoryCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { WarningList } from "../../components/ui/WarningList";
import { pinFocusManager } from "../../lib/discovery/focusUser";
import { usePinnedUserIds } from "../../lib/discovery/usePinnedUserIds";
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

function listManagers(
  managers: DirectoryManagerCard[],
  pinnedUserIds: readonly string[],
) {
  return pinFocusManager([...managers].sort(byOverallRecord), pinnedUserIds);
}

export function LeagueMembersPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();
  const pinnedUserIds = usePinnedUserIds();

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
    pinnedUserIds,
  );
  const former = listManagers(
    listed.filter((m) => m.membershipStatus === "former"),
    pinnedUserIds,
  );

  return (
    <div>
      {warnings.length > 0 ? (
        <div className="mb-6">
          <WarningList warnings={warnings} />
        </div>
      ) : null}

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
        collapse
      />
    </div>
  );
}

function MemberSection({
  title,
  managers,
  leagueId,
  empty,
  collapse = false,
}: {
  title: string;
  managers: DirectoryManagerCard[];
  leagueId: string;
  empty: string;
  collapse?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = collapse ? Math.ceil(managers.length / 2) : managers.length;
  const shown = expanded || !collapse ? managers : managers.slice(0, visible);
  const canToggle = collapse && managers.length > visible;

  return (
    <MembershipSection title={title} count={managers.length} empty={empty}>
      <ul>
        {shown.map((manager, index) => (
          <li key={manager.managerId}>
            <ManagerDirectoryCard
              manager={manager}
              leagueId={leagueId}
              first={index === 0}
            />
          </li>
        ))}
      </ul>
      {canToggle ? (
        <button
          type="button"
          className="mt-4 text-[15px] font-semibold text-(--accent)"
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? "Show less" : `Show all ${managers.length}`}
        </button>
      ) : null}
    </MembershipSection>
  );
}
