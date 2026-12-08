import type { DirectoryManagerCard } from "../../../../shared/api/overview";
import type { SeasonStandingRow } from "../../../../shared/api/seasons";
import { cn } from "../../../lib/cn";
import { formatRecord } from "../../../lib/format/record";
import { seasonFinishLabel } from "../../../lib/format/seasonFinish";
import { managerTitle } from "../../../lib/format/managerIdentity";
import { EmptyState } from "../../ui/EmptyState";
import { ManagerAvatar } from "../ManagerAvatar";
import { ManagerName } from "../ManagerName";
import { StatPair } from "./SeasonMarks";
import { managerAvatarUrl, monoState, panelEdge, ringSm } from "./seasonChrome";

export function SeasonStandingsCard({
  leagueId,
  rows,
  playoffField,
  isCurrentSeason,
  managers,
}: {
  leagueId: string;
  rows: SeasonStandingRow[];
  playoffField: boolean;
  isCurrentSeason: boolean;
  managers: readonly DirectoryManagerCard[];
}) {
  const medianOn = rows.some((row) => row.medianRecord != null);

  if (rows.length === 0) {
    return (
      <div className="pt-5">
        <EmptyState
          title="No standings"
          description="No scored regular-season games yet."
        />
      </div>
    );
  }

  return (
    <ul className="mt-5">
      {rows.map((row, index) => (
        <StandingRow
          key={row.manager.managerId ?? row.manager.rosterSlotId ?? index}
          leagueId={leagueId}
          row={row}
          playoffField={playoffField}
          isCurrentSeason={isCurrentSeason}
          medianOn={medianOn}
          managers={managers}
          index={index}
          count={rows.length}
        />
      ))}
    </ul>
  );
}

function finishColor(label: string): string {
  switch (label) {
    case "Champion":
      return "text-(--accent)";
    case "Second place":
      return "text-[#8a9aab]";
    case "Playoffs":
      return "text-[#6fb9b0]";
    case "In season":
    case "Upcoming":
      return "text-[#93a1b3]";
    default:
      return "text-[#76879b]";
  }
}

function StandingRow({
  leagueId,
  row,
  playoffField,
  isCurrentSeason,
  medianOn,
  managers,
  index,
  count,
}: {
  leagueId: string;
  row: SeasonStandingRow;
  playoffField: boolean;
  isCurrentSeason: boolean;
  medianOn: boolean;
  managers: readonly DirectoryManagerCard[];
  index: number;
  count: number;
}) {
  const finish = seasonFinishLabel({
    championship: row.championship,
    runnerUp: row.runnerUp,
    playoffAppearance: row.playoffAppearance,
    playoffField,
    isCurrentSeason,
    record: row.regularSeason,
  });
  const stats = medianOn
    ? [
        { value: formatRecord(row.overallRecord), unit: "overall" },
        { value: formatRecord(row.regularSeason), unit: "H2H" },
        {
          value: formatRecord(row.medianRecord ?? { wins: 0, losses: 0, ties: 0 }),
          unit: "median",
        },
        { value: row.pointsFor.toFixed(1), unit: "PF" },
        { value: row.pointsAgainst.toFixed(1), unit: "PA" },
      ]
    : [
        { value: formatRecord(row.regularSeason), unit: "H2H" },
        { value: row.pointsFor.toFixed(1), unit: "PF" },
        { value: row.pointsAgainst.toFixed(1), unit: "PA" },
      ];

  return (
    <li
      className={cn(
        "grid grid-cols-[32px_minmax(0,1fr)] items-start gap-x-3",
        medianOn
          ? "sm:grid-cols-[32px_minmax(0,1fr)_repeat(5,auto)_auto]"
          : "sm:grid-cols-[32px_minmax(0,1fr)_76px_92px_92px_124px]",
        "sm:items-center",
        panelEdge(index, count),
      )}
    >
      <ManagerAvatar
        size="xs"
        url={managerAvatarUrl(managers, row.manager)}
        displayName={row.manager.displayName}
        username={row.manager.username}
        className={cn(ringSm, "mt-0.5 sm:mt-0")}
      />
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 sm:contents">
        <span className="font-display min-w-0 truncate text-[17px] font-semibold tracking-[-0.02em] text-(--text-primary)">
          {row.manager.managerId ? (
            <ManagerName
              leagueId={leagueId}
              managerId={row.manager.managerId}
              displayName={row.manager.displayName}
              username={row.manager.username}
            />
          ) : (
            managerTitle(row.manager)
          )}
        </span>
        <span
          className={cn(monoState, "sm:order-1 sm:justify-self-end", finishColor(finish))}
        >
          {finish}
        </span>
        <div className="col-span-full mt-[5px] flex flex-wrap items-baseline gap-x-3.5 gap-y-0.5 sm:contents">
          {stats.map((stat) => (
            <StatPair key={stat.unit} value={stat.value} unit={stat.unit} />
          ))}
        </div>
      </div>
    </li>
  );
}
