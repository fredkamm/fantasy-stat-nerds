import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../../shared/api/overview";
import type { SeasonManagerRef } from "../../../../shared/api/seasons";
import { cn } from "../../../lib/cn";
import { managerLabel } from "../../../lib/format/managerLabel";
import { AwardGlyph } from "../awards/AwardGlyph";
import { ManagerAvatar } from "../ManagerAvatar";
import { RowChevron } from "./SeasonMarks";
import { managerAvatarUrl, monoWide, ringLg } from "./seasonChrome";

export function SeasonFinishRows({
  leagueId,
  champion,
  runnerUp,
  managers,
}: {
  leagueId: string;
  champion: SeasonManagerRef | null;
  runnerUp: SeasonManagerRef | null;
  managers: readonly DirectoryManagerCard[];
}) {
  const rows = [
    champion ? { label: "Champion" as const, manager: champion } : null,
    runnerUp ? { label: "Second place" as const, manager: runnerUp } : null,
  ].filter(
    (row): row is { label: "Champion" | "Second place"; manager: SeasonManagerRef } =>
      Boolean(row),
  );
  if (rows.length === 0) return null;

  return (
    <ul className="mt-10">
      {rows.map((row, index) => (
        <li key={row.label}>
          <FinishRow
            leagueId={leagueId}
            label={row.label}
            manager={row.manager}
            managers={managers}
            first={index === 0}
            last={index === rows.length - 1}
          />
        </li>
      ))}
    </ul>
  );
}

function FinishRow({
  leagueId,
  label,
  manager,
  managers,
  first,
  last,
}: {
  leagueId: string;
  label: "Champion" | "Second place";
  manager: SeasonManagerRef;
  managers: readonly DirectoryManagerCard[];
  first: boolean;
  last: boolean;
}) {
  const name = managerLabel(manager);
  const rowClass = cn(
    "grid grid-cols-[40px_minmax(0,1fr)_10px] items-center gap-x-3.5 py-4.5 text-(--text-primary) min-[900px]:py-5",
    first ? "border-t border-[#243141]" : "border-t border-[#1c2633]",
    last && "border-b border-[#1c2633]",
  );
  const body = (
    <>
      <ManagerAvatar
        size="sm"
        url={managerAvatarUrl(managers, manager)}
        displayName={manager.displayName}
        username={manager.username}
        className={ringLg}
      />
      <span className="min-w-0">
        <span className={cn(monoWide, "block text-(--text-secondary)")}>{label}</span>
        <span className="mt-0.75 flex min-w-0 items-center gap-2">
          <span className="font-display min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em]">
            {name}
          </span>
          <AwardGlyph kind={label === "Champion" ? "champion" : "runnerUp"} />
        </span>
      </span>
      <RowChevron className="justify-self-center" />
    </>
  );

  if (!manager.managerId) return <div className={rowClass}>{body}</div>;

  return (
    <Link
      to={`/leagues/${leagueId}/managers/${manager.managerId}`}
      className={cn(
        rowClass,
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)",
      )}
    >
      {body}
    </Link>
  );
}
