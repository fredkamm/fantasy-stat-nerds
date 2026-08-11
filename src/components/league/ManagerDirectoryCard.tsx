import { Link } from "react-router";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import { formatSeasonSpan } from "../../lib/format/seasons";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

function formatRecord(record: { wins: number; losses: number; ties: number }): string {
  if (record.ties > 0) return `${record.wins}-${record.losses}-${record.ties}`;
  return `${record.wins}-${record.losses}`;
}

function initials(name: string | null, username: string | null): string {
  const source = name || username || "?";
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

type ManagerDirectoryCardProps = {
  manager: DirectoryManagerCard;
  leagueId: string;
};

export function ManagerDirectoryCard({ manager, leagueId }: ManagerDirectoryCardProps) {
  const title = manager.displayName || manager.username || manager.managerId;

  return (
    <Card as="article" className="space-y-3">
      <div className="flex items-start gap-3">
        {manager.avatarUrl ? (
          <img
            src={manager.avatarUrl}
            alt=""
            className="size-12 shrink-0 rounded-full object-cover"
            width={48}
            height={48}
          />
        ) : (
          <div
            className="font-display flex size-12 shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-sm font-semibold text-(--accent)"
            aria-hidden
          >
            {initials(manager.displayName, manager.username)}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-(--text-primary)">{title}</h3>
              {(manager.username || manager.teamName) && (
                <p className="text-sm text-(--text-secondary)">
                  {[manager.username ? `@${manager.username}` : null, manager.teamName]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            <Badge tone={manager.membershipStatus === "current" ? "success" : "neutral"}>
              {manager.membershipStatus === "current" ? "Current" : "Alumni"}
            </Badge>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
        <div>
          <dt className="text-(--text-secondary)">Career</dt>
          <dd className="font-medium">{formatRecord(manager.careerRecord)}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Playoffs</dt>
          <dd className="font-medium">{formatRecord(manager.playoffRecord)}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Missed PO</dt>
          <dd className="font-medium">{manager.missedPlayoffs}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Titles</dt>
          <dd className="font-medium">{manager.championships}</dd>
        </div>
        <div>
          <dt className="text-(--text-secondary)">Seasons</dt>
          <dd className="font-medium">{manager.seasons.length || "—"}</dd>
        </div>
      </dl>

      <p className="text-sm text-(--text-secondary)">
        {manager.seasons.length > 0 ? formatSeasonSpan(manager.seasons) : "No primary seasons"}
        {manager.coOwnerSeasons.length > 0
          ? ` · Co-owner: ${formatSeasonSpan(manager.coOwnerSeasons)}`
          : ""}
      </p>

      <Link
        to={`/leagues/${leagueId}/managers/${manager.managerId}`}
        className="min-h-touch inline-flex items-center font-medium"
      >
        Manager profile
      </Link>
    </Card>
  );
}
