import { Link } from "react-router";
import type { SeasonListItem } from "../../../../shared/api/seasons";
import { formatLeagueStatus } from "../../../../shared/sleeper/display";
import { cn } from "../../../lib/cn";
import { Badge } from "../../ui/Badge";

export function SeasonHero({
  leagueId,
  season,
}: {
  leagueId: string;
  season: SeasonListItem;
}) {
  const year = season.season ?? season.leagueSeasonId;
  const live = season.status === "in_season";
  const status = formatLeagueStatus(season.status);

  return (
    <header className="space-y-3">
      <Link
        to={`/leagues/${leagueId}/seasons`}
        className="text-sm font-medium text-(--accent)"
      >
        ← All seasons
      </Link>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <h2
          className={cn(
            "font-display text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl",
            live ? "text-(--accent)" : "text-(--text-primary)",
          )}
        >
          {year}
        </h2>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {season.isCurrentSeason && !live ? (
            <Badge tone="success">This season</Badge>
          ) : null}
          {status ? <Badge tone={live ? "success" : "neutral"}>{status}</Badge> : null}
          {season.leagueSize != null ? <Badge>{season.leagueSize} teams</Badge> : null}
          {season.playoffSize != null ? (
            <Badge>{season.playoffSize} playoff teams</Badge>
          ) : null}
        </div>
      </div>
    </header>
  );
}
