import { CalendarDays } from "lucide-react";
import { Link } from "react-router";
import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";
import { seasonTeamLabel } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { seasonFinishLabel, seasonFinishTone } from "../../lib/format/seasonFinish";
import { Badge } from "../ui/Badge";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import { EmptyState } from "../ui/EmptyState";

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
  const latest = seasons[0];
  const preview = latest
    ? `${latest.season ?? latest.leagueSeasonId} · ${formatRecord(latest.record)} · ${seasonFinishLabel(latest)}`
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
                <SeasonCard leagueId={leagueId} row={row} />
              </li>
            ))}
          </ul>
          <table className="mt-2 hidden w-full table-fixed border-collapse text-left sm:table">
            <caption className="sr-only">Seasons</caption>
            <colgroup>
              <col className="w-[36%]" />
              <col className="w-[12%]" />
              <col className="w-[14%]" />
              <col className="w-[14%]" />
              <col className="w-[24%]" />
            </colgroup>
            <thead>
              <tr className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
                <th className="pb-1 font-semibold" scope="col">
                  Season
                </th>
                <th className="pb-1 font-semibold" scope="col">
                  H2H
                </th>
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
                <SeasonTableRow key={row.leagueSeasonId} leagueId={leagueId} row={row} />
              ))}
            </tbody>
          </table>
        </>
      )}
    </CollapsibleCard>
  );
}

function seasonValues(row: ManagerSeasonRow) {
  const playoffGames =
    row.playoffRecord.wins + row.playoffRecord.losses + row.playoffRecord.ties;
  return {
    seasonSegment: row.season ?? row.leagueSeasonId,
    h2h: formatRecord(row.record),
    pf: row.pointsFor > 0 ? row.pointsFor.toFixed(1) : "—",
    playoffs: playoffGames > 0 ? formatRecord(row.playoffRecord) : "—",
  };
}

function SeasonCard({ leagueId, row }: { leagueId: string; row: ManagerSeasonRow }) {
  const { seasonSegment, h2h, pf, playoffs } = seasonValues(row);

  return (
    <Link
      to={`/leagues/${leagueId}/seasons/${seasonSegment}`}
      className="-mx-4 grid grid-cols-3 gap-x-3 gap-y-2 px-4 py-3 [grid-template-areas:'year_year_finish'_'h2h_pf_po'] hover:bg-(--surface-elevated)"
    >
      <div className="min-w-0 [grid-area:year]">
        <SeasonIdentity row={row} />
      </div>
      <Stat label="H2H" value={h2h} className="[grid-area:h2h]" />
      <Stat label="PF" value={pf} className="[grid-area:pf]" />
      <Stat label="Playoffs" value={playoffs} className="[grid-area:po]" />
      <div className="justify-self-end [grid-area:finish]">
        <Badge tone={seasonFinishTone(row)}>{seasonFinishLabel(row)}</Badge>
      </div>
    </Link>
  );
}

function SeasonTableRow({ leagueId, row }: { leagueId: string; row: ManagerSeasonRow }) {
  const { seasonSegment, h2h, pf, playoffs } = seasonValues(row);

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
      <td className="py-3 pr-3 align-middle font-mono text-sm font-semibold tabular-nums text-(--text-primary)">
        {h2h}
      </td>
      <td className="py-3 pr-3 align-middle font-mono text-sm font-semibold tabular-nums text-(--text-primary)">
        {pf}
      </td>
      <td className="py-3 pr-3 align-middle font-mono text-sm font-semibold tabular-nums text-(--text-primary)">
        {playoffs}
      </td>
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
