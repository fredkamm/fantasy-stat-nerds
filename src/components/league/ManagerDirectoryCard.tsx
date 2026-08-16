import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ManagerCardHeader, managerCardClassName } from "./ManagerCardHeader";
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
    <Card as="article" className={managerCardClassName}>
      <ManagerCardHeader
        avatarUrl={manager.avatarUrl}
        displayName={manager.displayName}
        username={manager.username}
        title={title}
        subtitle={managerSubtitle(manager)}
      />

      <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5 scrollbar-none">
        <Badge tone={manager.membershipStatus === "current" ? "success" : "neutral"}>
          {manager.membershipStatus === "current" ? "Current" : "Alumni"}
        </Badge>
        {manager.seasons.length > 0 ? (
          <Badge tone="neutral">{formatLeagueAge(manager.seasons.length)}</Badge>
        ) : null}
        {manager.seasons.length > 0 ? (
          <Badge tone="neutral">{formatSeasonSpan(manager.seasons)}</Badge>
        ) : null}
        {manager.coOwnerSeasons.length > 0 ? (
          <Badge tone="neutral">{`Co-owner ${formatSeasonSpan(manager.coOwnerSeasons)}`}</Badge>
        ) : null}
      </div>

      <div className="mt-3">
        <ManagerStatRail
          items={[
            { label: "H2H", value: formatRecord(manager.careerRecord) },
            ...(manager.medianRecord
              ? [{ label: "Median", value: formatRecord(manager.medianRecord) }]
              : []),
            { label: "Playoffs", value: formatRecord(manager.playoffRecord) },
            { label: "Missed PO", value: manager.missedPlayoffs },
            { label: "Titles", value: manager.championships },
          ]}
        />
      </div>

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="absolute inset-0 rounded-lg"
        aria-label={`Open ${title} profile`}
      />
    </Card>
  );
}
