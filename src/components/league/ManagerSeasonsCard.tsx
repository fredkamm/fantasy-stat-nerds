import { CalendarDays } from "lucide-react";
import { Link } from "react-router";
import type { ManagerSeasonRow } from "../../../shared/api/managerProfile";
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
      title="Season by season"
      icon={CalendarDays}
      iconTone="accent"
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      {seasons.length === 0 ? (
        <div className="pt-4">
          <EmptyState
            title="No season history"
            description="No scored games or membership snapshots were found for this manager."
          />
        </div>
      ) : (
        <ol className="divide-y divide-(--border)">
          {seasons.map((row) => {
            const seasonSegment = row.season ?? row.leagueSeasonId;
            return (
              <li key={row.leagueSeasonId} className="flex items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-(--text-primary)">
                    <Link to={`/leagues/${leagueId}/seasons/${seasonSegment}`}>
                      {row.season ?? row.leagueSeasonId}
                    </Link>
                  </p>
                  <p className="mt-0.5 text-xs text-(--text-secondary)">
                    {formatRecord(row.record)}
                    {row.playoffRecord.wins + row.playoffRecord.losses + row.playoffRecord.ties > 0
                      ? ` · PO ${formatRecord(row.playoffRecord)}`
                      : ""}
                    {row.pointsFor > 0 ? ` · ${row.pointsFor.toFixed(1)} PF` : ""}
                    {row.teamName ? ` · ${row.teamName}` : ""}
                  </p>
                </div>
                <Badge tone={seasonFinishTone(row)}>{seasonFinishLabel(row)}</Badge>
              </li>
            );
          })}
        </ol>
      )}
    </CollapsibleCard>
  );
}
