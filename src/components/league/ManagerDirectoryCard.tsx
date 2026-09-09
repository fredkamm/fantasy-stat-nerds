import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord, formatRecordSplit } from "../../lib/format/record";
import { ManagerCardHeader } from "./ManagerCardHeader";
import { ManagerStatRail } from "./ManagerStatRail";

export function ManagerDirectoryCard({
  manager,
  leagueId,
}: {
  manager: DirectoryManagerCard;
  leagueId: string;
}) {
  const title = managerTitle(manager);

  return (
    <article className="group relative min-w-0 px-3 py-2.5 transition hover:bg-(--surface-elevated) sm:px-4 sm:py-3">
      <ManagerCardHeader
        avatarUrl={manager.avatarUrl}
        displayName={manager.displayName}
        username={manager.username}
        title={title}
        subtitle={managerSubtitle(manager)}
        awards={manager.awards ?? []}
        membershipStatus={manager.membershipStatus}
        seasons={manager.seasons}
        coOwnerSeasons={manager.coOwnerSeasons}
      />

      <ManagerStatRail
        className="mt-2"
        items={[
          ...formatRecordSplit(manager.careerRecord, manager.medianRecord),
          { label: "Playoffs", value: formatRecord(manager.playoffRecord) },
        ]}
      />

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="absolute inset-0 z-0"
        aria-label={`Open ${title} profile`}
      />
    </article>
  );
}
