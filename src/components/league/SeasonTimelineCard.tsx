import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import type { AssembledSeasonSummary } from "../../../shared/api/history";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { cn } from "../../lib/cn";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

export function SeasonTimelineCard({
  season,
  leagueId,
  showLeagueName,
}: {
  season: AssembledSeasonSummary;
  leagueId: string;
  /** Only when the league name actually changed across seasons. */
  showLeagueName: boolean;
}) {
  const status = formatLeagueStatus(season.status);
  const year = season.season ?? "—";
  const href = season.season ? `/leagues/${leagueId}/seasons/${season.season}` : null;
  const live = season.status === "in_season";
  const teams = season.totalRosters;
  const playoffTeams = season.playoffTeams;
  const members =
    season.memberCount != null && season.memberCount !== teams
      ? season.memberCount
      : null;

  const meta: string[] = [];
  if (teams != null) meta.push(`${teams} teams`);
  if (members != null) meta.push(`${members} members`);
  if (playoffTeams != null) meta.push(`${playoffTeams} playoff teams`);

  const row = (
    <div className="flex min-w-0 items-center gap-4 sm:gap-6">
      <h3
        className={cn(
          "font-display w-24 shrink-0 text-3xl leading-none font-semibold tracking-tight tabular-nums sm:w-28 sm:text-4xl",
          live ? "text-(--accent)" : "text-(--text-primary)",
        )}
      >
        {year}
      </h3>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {showLeagueName && season.name ? (
            <span className="truncate text-sm text-(--text-secondary)">
              {season.name}
            </span>
          ) : null}
          {season.isCurrentSeason && !live ? (
            <Badge tone="success">This season</Badge>
          ) : null}
          {status ? <Badge tone={live ? "success" : "neutral"}>{status}</Badge> : null}
        </div>
        {meta.length > 0 ? (
          <p className="font-stat shrink-0 text-sm text-(--text-secondary)">
            {meta.join(" · ")}
          </p>
        ) : null}
      </div>

      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-(--text-secondary) transition group-hover:bg-(--accent-soft) group-hover:text-(--accent) sm:size-9"
        aria-hidden
      >
        <ChevronRight className="size-5" />
      </span>
    </div>
  );

  return (
    <Card
      as="article"
      padded={false}
      className="group hover:shadow-glow px-4 py-3.5 transition focus-within:border-(--accent) hover:border-(--accent) sm:px-5"
    >
      {href ? (
        <Link to={href} className="block min-w-0" aria-label={`Open ${year} season`}>
          {row}
        </Link>
      ) : (
        row
      )}
    </Card>
  );
}
