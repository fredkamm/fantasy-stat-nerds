import { Table2 } from "lucide-react";
import type { SeasonStandingRow } from "../../../../shared/api/seasons";
import { formatRecord } from "../../../lib/format/record";
import { seasonFinishLabel, seasonFinishTone } from "../../../lib/format/seasonFinish";
import { managerTitle, managerSubtitle } from "../../../lib/format/managerIdentity";
import { Badge } from "../../ui/Badge";
import { CollapsibleCard } from "../../ui/CollapsibleCard";
import { EmptyState } from "../../ui/EmptyState";
import { ManagerName } from "../ManagerName";

export function SeasonStandingsCard({
  leagueId,
  rows,
  playoffField,
  isCurrentSeason,
  open,
  onToggle,
}: {
  leagueId: string;
  rows: SeasonStandingRow[];
  playoffField: boolean;
  isCurrentSeason: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const medianOn = rows.some((row) => row.medianRecord != null);
  const leader = rows[0];
  const preview = leader
    ? `${managerTitle(leader.manager)} · ${formatRecord(leader.overallRecord)}`
    : "No standings yet.";

  return (
    <CollapsibleCard
      id="standings"
      title="Standings"
      icon={Table2}
      iconTone="accent"
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      {rows.length === 0 ? (
        <div className="pt-4">
          <EmptyState title="No standings" description="No scored regular-season games yet." />
        </div>
      ) : (
        <>
          <ul className="divide-y divide-(--border) pt-2 sm:hidden">
            {rows.map((row) => (
              <li key={row.manager.managerId ?? row.manager.displayName ?? "standing"}>
                <StandingCard
                  leagueId={leagueId}
                  row={row}
                  playoffField={playoffField}
                  isCurrentSeason={isCurrentSeason}
                  medianOn={medianOn}
                />
              </li>
            ))}
          </ul>
          <table className="mt-2 hidden w-full table-fixed border-collapse text-left sm:table">
            <caption className="sr-only">Standings</caption>
            <thead>
              <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
                <th className="pb-1 font-semibold" scope="col">
                  Manager
                </th>
                <th className="pb-1 font-semibold" scope="col">
                  {medianOn ? "Overall" : "H2H"}
                </th>
                {medianOn ? (
                  <>
                    <th className="pb-1 font-semibold" scope="col">
                      H2H
                    </th>
                    <th className="pb-1 font-semibold" scope="col">
                      Median
                    </th>
                  </>
                ) : null}
                <th className="pb-1 font-semibold" scope="col">
                  PF
                </th>
                <th className="pb-1 font-semibold" scope="col">
                  PA
                </th>
                <th className="pb-1 text-right font-semibold" scope="col">
                  Finish
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <StandingTableRow
                  key={row.manager.managerId ?? row.manager.displayName ?? "standing"}
                  leagueId={leagueId}
                  row={row}
                  playoffField={playoffField}
                  isCurrentSeason={isCurrentSeason}
                  medianOn={medianOn}
                />
              ))}
            </tbody>
          </table>
        </>
      )}
    </CollapsibleCard>
  );
}

function finishInput(
  row: SeasonStandingRow,
  playoffField: boolean,
  isCurrentSeason: boolean,
) {
  return {
    championship: row.championship,
    runnerUp: row.runnerUp,
    playoffAppearance: row.playoffAppearance,
    playoffField,
    isCurrentSeason,
    record: row.regularSeason,
  };
}

function StandingCard({
  leagueId,
  row,
  playoffField,
  isCurrentSeason,
  medianOn,
}: {
  leagueId: string;
  row: SeasonStandingRow;
  playoffField: boolean;
  isCurrentSeason: boolean;
  medianOn: boolean;
}) {
  const finish = finishInput(row, playoffField, isCurrentSeason);
  const subtitle = managerSubtitle(row.manager);

  return (
    <div
      className={
        medianOn
          ? "-mx-4 grid grid-cols-3 gap-x-3 gap-y-2 px-4 py-3 [grid-template-areas:'name_name_finish'_'overall_h2h_median']"
          : "-mx-4 grid grid-cols-3 gap-x-3 gap-y-2 px-4 py-3 [grid-template-areas:'name_name_finish'_'h2h_pf_pa']"
      }
    >
      <div className="min-w-0 [grid-area:name]">
        <ManagerCell leagueId={leagueId} row={row} subtitle={subtitle} />
      </div>
      {medianOn ? (
        <>
          <Stat label="Overall" value={formatRecord(row.overallRecord)} className="[grid-area:overall]" />
          <Stat label="H2H" value={formatRecord(row.regularSeason)} className="[grid-area:h2h]" />
          <Stat
            label="Median"
            value={formatRecord(row.medianRecord ?? { wins: 0, losses: 0, ties: 0 })}
            className="[grid-area:median]"
          />
        </>
      ) : (
        <>
          <Stat label="H2H" value={formatRecord(row.regularSeason)} className="[grid-area:h2h]" />
          <Stat label="PF" value={row.pointsFor.toFixed(1)} className="[grid-area:pf]" />
          <Stat label="PA" value={row.pointsAgainst.toFixed(1)} className="[grid-area:pa]" />
        </>
      )}
      <div className="justify-self-end [grid-area:finish]">
        <Badge tone={seasonFinishTone(finish)}>{seasonFinishLabel(finish)}</Badge>
      </div>
    </div>
  );
}

function StandingTableRow({
  leagueId,
  row,
  playoffField,
  isCurrentSeason,
  medianOn,
}: {
  leagueId: string;
  row: SeasonStandingRow;
  playoffField: boolean;
  isCurrentSeason: boolean;
  medianOn: boolean;
}) {
  const finish = finishInput(row, playoffField, isCurrentSeason);
  const subtitle = managerSubtitle(row.manager);

  return (
    <tr className="border-t border-(--border)">
      <th className="py-3 pr-3 align-middle font-normal" scope="row">
        <ManagerCell leagueId={leagueId} row={row} subtitle={subtitle} />
      </th>
      <td className="py-3 pr-3 align-middle font-mono text-base font-semibold tabular-nums text-(--text-primary)">
        {formatRecord(medianOn ? row.overallRecord : row.regularSeason)}
      </td>
      {medianOn ? (
        <>
          <td className="py-3 pr-3 align-middle font-mono text-sm tabular-nums text-(--text-secondary)">
            {formatRecord(row.regularSeason)}
          </td>
          <td className="py-3 pr-3 align-middle font-mono text-sm tabular-nums text-(--text-secondary)">
            {formatRecord(row.medianRecord ?? { wins: 0, losses: 0, ties: 0 })}
          </td>
        </>
      ) : null}
      <td className="py-3 pr-3 align-middle font-mono text-sm tabular-nums text-(--text-secondary)">
        {row.pointsFor.toFixed(1)}
      </td>
      <td className="py-3 pr-3 align-middle font-mono text-sm tabular-nums text-(--text-secondary)">
        {row.pointsAgainst.toFixed(1)}
      </td>
      <td className="py-3 align-middle text-right">
        <Badge tone={seasonFinishTone(finish)}>{seasonFinishLabel(finish)}</Badge>
      </td>
    </tr>
  );
}

function ManagerCell({
  leagueId,
  row,
  subtitle,
}: {
  leagueId: string;
  row: SeasonStandingRow;
  subtitle: string | null;
}) {
  return (
    <>
      <p className="truncate font-medium">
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
      </p>
      {subtitle ? <p className="truncate text-xs text-(--text-secondary)">{subtitle}</p> : null}
    </>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {label}
      </p>
      <p className="font-mono text-sm font-semibold tabular-nums text-(--text-primary)">{value}</p>
    </div>
  );
}
