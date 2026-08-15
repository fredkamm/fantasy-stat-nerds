import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { initials } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { ManagerStatRail } from "./ManagerStatRail";

type ManagerDirectoryCardProps = {
  manager: DirectoryManagerCard;
  leagueId: string;
};

export function ManagerDirectoryCard({ manager, leagueId }: ManagerDirectoryCardProps) {
  const title = managerTitle(manager);
  const subtitle = managerSubtitle(manager);
  const railItems = [
    { label: "H2H", value: formatRecord(manager.careerRecord) },
    ...(manager.medianRecord
      ? [{ label: "Median", value: formatRecord(manager.medianRecord) }]
      : []),
    { label: "Playoffs", value: formatRecord(manager.playoffRecord) },
    { label: "Missed PO", value: manager.missedPlayoffs },
    { label: "Titles", value: manager.championships },
  ];

  return (
    <Card
      as="article"
      className="group relative p-3 transition hover:border-(--accent) hover:shadow-glow focus-within:border-(--accent) sm:p-4"
    >
      <div className="flex items-center gap-3">
        {manager.avatarUrl ? (
          <img
            src={manager.avatarUrl}
            alt=""
            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-(--border) transition group-hover:ring-(--accent) sm:size-12"
            width={48}
            height={48}
          />
        ) : (
          <div
            className="font-display flex size-10 shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-sm font-semibold text-(--accent) ring-1 ring-(--border) transition group-hover:ring-(--accent) sm:size-12"
            aria-hidden
          >
            {initials(manager.displayName, manager.username)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="font-display truncate text-base font-semibold text-(--text-primary)">
            {title}
          </h3>
          {subtitle ? (
            <p className="truncate text-xs text-(--text-secondary) sm:text-sm">{subtitle}</p>
          ) : null}
        </div>

        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) sm:size-9"
          aria-hidden
        >
          <ChevronRight className="size-5" />
        </span>
      </div>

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
        <ManagerStatRail items={railItems} />
      </div>

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="absolute inset-0 rounded-lg"
        aria-label={`Open ${title} profile`}
      />
    </Card>
  );
}
