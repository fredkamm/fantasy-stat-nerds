import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { initials } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

type ManagerDirectoryCardProps = {
  manager: DirectoryManagerCard;
  leagueId: string;
};

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-3 py-2.5 sm:block sm:px-3 sm:py-2 sm:text-left">
      <dt className="text-sm text-(--text-secondary) sm:text-[11px] sm:font-semibold sm:tracking-[0.12em] sm:uppercase">
        {label}
      </dt>
      <dd className="font-mono text-base font-semibold tabular-nums text-(--text-primary) sm:mt-0.5 sm:text-sm">
        {value}
      </dd>
    </div>
  );
}

export function ManagerDirectoryCard({ manager, leagueId }: ManagerDirectoryCardProps) {
  const title = manager.displayName || manager.username || manager.managerId;
  const subtitle = [manager.username ? `@${manager.username}` : null, manager.teamName]
    .filter(Boolean)
    .join(" · ");
  const statCount = manager.medianRecord ? 5 : 4;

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

      <dl
        className={
          statCount === 5
            ? "mt-3 divide-y divide-(--border) overflow-hidden rounded-md border border-(--border) bg-(--surface-elevated) sm:grid sm:grid-cols-5 sm:divide-x sm:divide-y-0"
            : "mt-3 divide-y divide-(--border) overflow-hidden rounded-md border border-(--border) bg-(--surface-elevated) sm:grid sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        }
      >
        <Stat label="H2H" value={formatRecord(manager.careerRecord)} />
        {manager.medianRecord ? (
          <Stat label="Median" value={formatRecord(manager.medianRecord)} />
        ) : null}
        <Stat label="Playoffs" value={formatRecord(manager.playoffRecord)} />
        <Stat label="Missed PO" value={manager.missedPlayoffs} />
        <Stat label="Titles" value={manager.championships} />
      </dl>

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="absolute inset-0 rounded-lg"
        aria-label={`Open ${title} profile`}
      />
    </Card>
  );
}
