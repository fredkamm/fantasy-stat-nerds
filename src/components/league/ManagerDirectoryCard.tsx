import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { combineRecords } from "../../../shared/domain/stats";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { Card } from "../ui/Card";
import { interactiveCardClassName } from "../ui/interactiveCard";
import { ManagerCardHeader } from "./ManagerCardHeader";
import { ManagerStatRail, type ManagerStatRailItem } from "./ManagerStatRail";

export function ManagerDirectoryCard({
  manager,
  leagueId,
}: {
  manager: DirectoryManagerCard;
  leagueId: string;
}) {
  const title = managerTitle(manager);

  return (
    <Card as="article" padded={false} className={interactiveCardClassName}>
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

      <ManagerStatRail className="mt-2" items={directoryRailItems(manager)} />

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="absolute inset-0 rounded-lg"
        aria-label={`Open ${title} profile`}
      />
    </Card>
  );
}

function directoryRailItems(manager: DirectoryManagerCard): ManagerStatRailItem[] {
  const playoffs = {
    label: "Playoffs",
    value: formatRecord(manager.playoffRecord),
  };
  if (!manager.medianRecord) {
    return [{ label: "H2H", value: formatRecord(manager.careerRecord) }, playoffs];
  }
  return [
    {
      label: "Overall",
      value: formatRecord(combineRecords(manager.careerRecord, manager.medianRecord)),
    },
    { label: "H2H", value: formatRecord(manager.careerRecord) },
    { label: "Median", value: formatRecord(manager.medianRecord) },
    playoffs,
  ];
}
