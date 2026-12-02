import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { combineRecords } from "../../../shared/domain/stats";
import { cn } from "../../lib/cn";
import { countLabel } from "../../lib/format/count";
import { managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerAwardBadges } from "./awards/ManagerAwardBadges";

export function ManagerDirectoryCard({
  manager,
  leagueId,
  first = false,
}: {
  manager: DirectoryManagerCard;
  leagueId: string;
  first?: boolean;
}) {
  const title = managerTitle(manager);
  const tenure = tenureLine(manager.seasons);
  const awards = manager.awards ?? [];
  const overall = manager.medianRecord
    ? combineRecords(manager.careerRecord, manager.medianRecord)
    : manager.careerRecord;

  return (
    <Link
      to={`/leagues/${leagueId}/managers/${manager.managerId}`}
      aria-label={`Open ${title} profile`}
      className={cn(
        "grid grid-cols-[40px_minmax(0,1fr)_10px] items-start gap-x-3.5 py-4.5 min-[900px]:gap-x-4 min-[900px]:py-5",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
        first ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
      )}
    >
      <ManagerAvatar
        url={manager.avatarUrl}
        displayName={manager.displayName}
        username={manager.username}
        size="sm"
        className="mt-0.5 size-10! bg-transparent! ring-[#243141] sm:size-10!"
      />
      <div className="min-w-0">
        <span className="font-display block truncate text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)">
          {title}
        </span>
        {tenure ? (
          <span className="mt-0.75 block text-[13px] text-(--text-secondary)">
            {tenure}
          </span>
        ) : null}
        {awards.length > 0 ? (
          <ManagerAwardBadges awards={awards} size="sm" className="mt-1.25" />
        ) : null}
      </div>
      <span
        aria-hidden
        className="col-start-3 row-start-1 mt-3.5 size-2 rotate-45 border-t-[1.5px] border-r-[1.5px] border-[#76879b] opacity-70"
      />
      <span className="col-start-2 mt-2 flex flex-col gap-0.5 text-[13px] leading-[1.45] text-(--text-secondary) min-[900px]:flex-row min-[900px]:flex-nowrap min-[900px]:items-baseline min-[900px]:gap-0 min-[900px]:whitespace-nowrap min-[900px]:[&>span+span]:before:px-1 min-[900px]:[&>span+span]:before:font-normal min-[900px]:[&>span+span]:before:text-(--text-secondary) min-[900px]:[&>span+span]:before:content-['·']">
        <span>
          <Stat value={formatRecord(overall)} label="overall" />
          {" · "}
          <Stat value={formatRecord(manager.careerRecord)} label="h2h" />
        </span>
        <span>
          {manager.medianRecord ? (
            <>
              <Stat value={formatRecord(manager.medianRecord)} label="median" />
              {" · "}
            </>
          ) : null}
          <Stat value={formatRecord(manager.playoffRecord)} label="playoffs" />
        </span>
      </span>
    </Link>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <>
      <b className="font-display pr-0.5 font-semibold text-(--text-primary)">{value}</b>
      {label}
    </>
  );
}

function tenureLine(seasons: string[]): string | null {
  if (seasons.length === 0) return null;
  const years = [
    ...new Set(
      seasons
        .map((value) => Number.parseInt(value, 10))
        .filter((year) => Number.isFinite(year)),
    ),
  ].sort((a, b) => a - b);
  const label = countLabel(years.length > 0 ? years.length : seasons.length, "season");
  if (years.length === 0) return label;
  const first = years[0]!;
  const last = years[years.length - 1]!;
  return first === last ? `${label} · ${first}` : `${label} · ${first}-${last}`;
}
