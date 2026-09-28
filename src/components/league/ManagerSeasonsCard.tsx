import { Link } from "react-router";
import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";
import { countLabel } from "../../lib/format/count";
import { formatRecord, recordGames } from "../../lib/format/record";
import { seasonFinishLabel } from "../../lib/format/seasonFinish";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";

export function ManagerSeasonsCard({
  leagueId,
  seasons,
  seasonCount,
}: {
  leagueId: string;
  seasons: ManagerSeasonRow[];
  /** Header total when `seasons` is only the visible sneak peek. */
  seasonCount?: number;
}) {
  return (
    <Card id="seasons-panel" padded={false} className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-4 py-3 sm:px-5">
        <h3 className="font-display text-base font-semibold text-(--text-primary)">
          Season history
        </h3>
        <p className="shrink-0 text-sm text-(--text-secondary)">
          {countLabel(seasonCount ?? seasons.length, "season")}
        </p>
      </div>

      {seasons.length === 0 ? (
        <div className="border-t border-(--border) px-4 py-4 sm:px-5">
          <EmptyState
            title="No seasons"
            description="No scored games or membership snapshots were found for this manager."
          />
        </div>
      ) : (
        <ul className="divide-y divide-(--border) border-t border-(--border)">
          {seasons.map((row) => (
            <li key={row.leagueSeasonId}>
              <SeasonRow leagueId={leagueId} row={row} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SeasonRow({ leagueId, row }: { leagueId: string; row: ManagerSeasonRow }) {
  const seasonSegment = row.season ?? row.leagueSeasonId;
  const regular =
    row.medianRecord != null ? formatRecord(row.overallRecord) : formatRecord(row.record);
  const playoffGames = recordGames(row.playoffRecord);
  const playoffs = playoffGames > 0 ? `Playoffs ${formatRecord(row.playoffRecord)}` : "—";

  return (
    <Link
      to={`/leagues/${leagueId}/seasons/${seasonSegment}`}
      className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-(--surface-elevated) sm:px-5"
    >
      <div className="min-w-0">
        <p className="font-display text-base font-semibold text-(--text-primary) tabular-nums">
          {seasonSegment}
        </p>
        <p className="mt-0.5 text-xs text-(--text-secondary)">Regular · {regular}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-medium text-(--text-primary)">
          {seasonFinishLabel(row)}
        </p>
        <p
          className={
            playoffGames > 0
              ? "mt-0.5 text-xs font-medium text-(--warning)"
              : "mt-0.5 text-xs text-(--text-secondary)"
          }
        >
          {playoffs}
        </p>
      </div>
    </Link>
  );
}
