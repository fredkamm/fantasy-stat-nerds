import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

type LeagueDiscoveryCardProps = {
  league: DiscoveryLeagueCard;
};

export function LeagueDiscoveryCard({ league }: LeagueDiscoveryCardProps) {
  const title = league.name ?? "Unnamed league";
  const meta = [
    league.leagueType,
    league.totalRosters != null ? `${league.totalRosters} teams` : null,
    league.season,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card as="article" className="space-y-3">
      <div className="flex items-start gap-3">
        {league.avatarUrl ? (
          <img
            src={league.avatarUrl}
            alt=""
            className="size-12 shrink-0 rounded-md object-cover"
            width={48}
            height={48}
          />
        ) : (
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-md bg-(--accent-soft) text-sm font-semibold text-(--accent)"
            aria-hidden
          >
            {(title.slice(0, 2) || "LG").toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-(--text-primary)">{title}</h3>
              <p className="text-sm text-(--text-secondary)">{meta || "Season details unavailable"}</p>
            </div>
            <div className="flex flex-wrap gap-1">
              {league.status ? <Badge>{league.status}</Badge> : null}
              {league.leagueType ? <Badge tone="accent">{league.leagueType}</Badge> : null}
              {league.fromAdjacentSeason ? <Badge tone="warning">Prior season</Badge> : null}
            </div>
          </div>
          <Link
            to={`/leagues/${league.leagueSeasonId}`}
            className="min-h-touch inline-flex items-center font-medium"
          >
            Open league
          </Link>
        </div>
      </div>
    </Card>
  );
}
