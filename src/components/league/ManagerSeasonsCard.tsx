import { CalendarDays } from "lucide-react";
import { Link } from "react-router";
import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";
import { seasonTeamLabel } from "../../lib/format/managerIdentity";
import { formatRecord, recordGames } from "../../lib/format/record";
import { seasonFinishLabel, seasonFinishTone } from "../../lib/format/seasonFinish";
import { Badge } from "../ui/Badge";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";
import { LabeledStat } from "../ui/LabeledStat";

export function ManagerSeasonsCard({
  leagueId,
  seasons,
  open,
  onToggle,
}: {
  leagueId: string;
  seasons: ManagerSeasonRow[];
  open: boolean;
  onToggle: () => void;
}) {
  const medianOn = seasons.some((row) => row.medianRecord != null);
  const latest = seasons[0];
  const preview = latest
    ? `${latest.season ?? latest.leagueSeasonId} · ${formatRecord(latest.overallRecord)} · ${seasonFinishLabel(latest)}`
    : "No seasons yet.";

  return (
    <CollapsibleCard
      id="seasons"
      title="Seasons"
      icon={CalendarDays}
      iconTone="accent"
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      {seasons.length === 0 ? (
        <div className="pt-4">
          <EmptyState
            title="No seasons"
            description="No scored games or membership snapshots were found for this manager."
          />
        </div>
      ) : (
        <>
          <ul className="divide-y divide-(--border) pt-2 sm:hidden">
            {seasons.map((row) => (
              <li key={row.leagueSeasonId}>
                <SeasonCard leagueId={leagueId} row={row} medianOn={medianOn} />
              </li>
            ))}
          </ul>
          <table className="mt-2 hidden w-full table-fixed border-collapse text-left sm:table">
            <caption className="sr-only">Seasons</caption>
            <colgroup>
              {medianOn ? (
                <>
                  <col className="w-[28%]" />
                  <col className="w-[11%]" />
                  <col className="w-[11%]" />
                  <col className="w-[11%]" />
                  <col className="w-[12%]" />
                  <col className="w-[12%]" />
                  <col className="w-[15%]" />
                </>
              ) : (
                <>
                  <col className="w-[36%]" />
                  <col className="w-[12%]" />
                  <col className="w-[14%]" />
                  <col className="w-[14%]" />
                  <col className="w-[24%]" />
                </>
              )}
            </colgroup>
            <thead>
              <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
                <th className="pb-1 font-semibold" scope="col">
                  Season
                </th>
                {medianOn ? (
                  <th className="pb-1 font-semibold" scope="col">
                    Overall
                  </th>
                ) : null}
                <th className="pb-1 font-semibold" scope="col">
                  H2H
                </th>
                {medianOn ? (
                  <th className="pb-1 font-semibold" scope="col">
                    Median
                  </th>
                ) : null}
                <th className="pb-1 font-semibold" scope="col">
                  PF
                </th>
                <th className="pb-1 font-semibold" scope="col">
                  Playoffs
                </th>
                <th className="pb-1 text-right font-semibold" scope="col">
                  Finish
                </th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((row) => (
                <SeasonTableRow
                  key={row.leagueSeasonId}
                  leagueId={leagueId}
                  row={row}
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

function seasonValues(row: ManagerSeasonRow) {
  return {
    seasonSegment: row.season ?? row.leagueSeasonId,
    overall: formatRecord(row.overallRecord),
    h2h: formatRecord(row.record),
    median: formatRecord(row.medianRecord ?? { wins: 0, losses: 0, ties: 0 }),
    pf: row.pointsFor > 0 ? row.pointsFor.toFixed(1) : "—",
    playoffs: recordGames(row.playoffRecord) > 0 ? formatRecord(row.playoffRecord) : "—",
  };
}

function SeasonCard({
  leagueId,
  row,
  medianOn,
}: {
  leagueId: string;
  row: ManagerSeasonRow;
  medianOn: boolean;
}) {
  const { seasonSegment, overall, h2h, median, pf, playoffs } = seasonValues(row);

  return (
    <Link
      to={`/leagues/${leagueId}/seasons/${seasonSegment}`}
      className={
        medianOn
          ? "-mx-4 grid grid-cols-3 gap-x-3 gap-y-2 px-4 py-3 [grid-template-areas:'year_year_finish'_'overall_h2h_median'_'pf_po_po'] hover:bg-(--surface-elevated)"
          : "-mx-4 grid grid-cols-3 gap-x-3 gap-y-2 px-4 py-3 [grid-template-areas:'year_year_finish'_'h2h_pf_po'] hover:bg-(--surface-elevated)"
      }
    >
      <div className="min-w-0 [grid-area:year]">
        <SeasonIdentity row={row} />
      </div>
      {medianOn ? (
        <>
          <LabeledStat label="Overall" value={overall} className="[grid-area:overall]" />
          <LabeledStat label="H2H" value={h2h} className="[grid-area:h2h]" />
          <LabeledStat label="Median" value={median} className="[grid-area:median]" />
        </>
      ) : (
        <LabeledStat label="H2H" value={h2h} className="[grid-area:h2h]" />
      )}
      <LabeledStat label="PF" value={pf} className="[grid-area:pf]" />
      <LabeledStat label="Playoffs" value={playoffs} className="[grid-area:po]" />
      <div className="justify-self-end [grid-area:finish]">
        <Badge tone={seasonFinishTone(row)}>{seasonFinishLabel(row)}</Badge>
      </div>
    </Link>
  );
}

function SeasonTableRow({
  leagueId,
  row,
  medianOn,
}: {
  leagueId: string;
  row: ManagerSeasonRow;
  medianOn: boolean;
}) {
  const { seasonSegment, overall, h2h, median, pf, playoffs } = seasonValues(row);

  return (
    <tr className="relative border-t border-(--border) hover:bg-(--surface-elevated)">
      <th className="py-3 pr-3 align-middle font-normal" scope="row">
        <Link
          to={`/leagues/${leagueId}/seasons/${seasonSegment}`}
          className="after:absolute after:inset-0"
        >
          <SeasonIdentity row={row} />
        </Link>
      </th>
      {medianOn ? <RecordCell value={overall} emphasis /> : null}
      <RecordCell value={h2h} emphasis={!medianOn} />
      {medianOn ? <RecordCell value={median} /> : null}
      <RecordCell value={pf} emphasis />
      <RecordCell value={playoffs} emphasis />
      <td className="py-3 align-middle text-right">
        <Badge tone={seasonFinishTone(row)}>{seasonFinishLabel(row)}</Badge>
      </td>
    </tr>
  );
}

function SeasonIdentity({ row }: { row: ManagerSeasonRow }) {
  const team = seasonTeamLabel(row);

  return (
    <>
      <p className="font-display text-lg font-semibold tabular-nums text-(--text-primary)">
        {row.season ?? row.leagueSeasonId}
      </p>
      {team ? <p className="truncate text-xs text-(--text-secondary)">{team}</p> : null}
    </>
  );
}

function RecordCell({ value, emphasis = false }: { value: string; emphasis?: boolean }) {
  return (
    <td
      className={
        emphasis
          ? "py-3 pr-3 align-middle font-stat text-sm font-semibold text-(--text-primary)"
          : "py-3 pr-3 align-middle font-stat text-sm text-(--text-secondary)"
      }
    >
      {value}
    </td>
  );
}
