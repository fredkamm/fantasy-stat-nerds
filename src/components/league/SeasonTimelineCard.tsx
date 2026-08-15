import { Link } from "react-router";
import type { AssembledSeasonSummary } from "../../../shared/api/history";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

export function SeasonTimelineCard({
  season,
  leagueId,
}: {
  season: AssembledSeasonSummary;
  leagueId: string;
}) {
  const status = formatLeagueStatus(season.status);

  return (
    <Card
      as="article"
      className="group relative transition hover:border-(--accent) hover:shadow-glow sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h3 className="font-display min-w-0 truncate text-lg font-semibold text-(--text-primary)">
              {season.name ?? "Unnamed league"}
            </h3>
            <span className="shrink-0 font-mono text-xs tracking-wide text-(--text-secondary)">
              {season.season ?? "Unknown season"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {season.role === "requested" ? (
              <Badge tone="accent">Selected</Badge>
            ) : (
              <Badge>Historical</Badge>
            )}
            {season.isCurrentSeason ? (
              <Badge tone="success">This season</Badge>
            ) : null}
            {status ? (
              <Badge tone={season.status === "in_season" ? "success" : "neutral"}>
                {status}
              </Badge>
            ) : null}
            {season.totalRosters != null ? (
              <MetaChip value={season.totalRosters} label="teams" />
            ) : null}
            {season.memberCount != null ? (
              <MetaChip value={season.memberCount} label="members" />
            ) : null}
            {season.matchupWeekCount != null ? (
              <MetaChip value={season.matchupWeekCount} label="matchup weeks" />
            ) : null}
            {season.winnersBracketGames != null ? (
              <MetaChip value={season.winnersBracketGames} label="playoff games" />
            ) : null}
          </div>
        </div>
        {season.season ? (
          <Link
            to={`/leagues/${leagueId}/seasons/${season.season}`}
            className="min-h-touch inline-flex items-center gap-1.5 rounded-md px-2 text-sm font-semibold after:absolute after:inset-0 after:rounded-lg"
          >
            Open season
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              &rarr;
            </span>
          </Link>
        ) : null}
      </div>
    </Card>
  );
}

function MetaChip({ value, label }: { value: number; label: string }) {
  return (
    <span className="rounded-md bg-(--surface-elevated) px-2 py-1 text-xs text-(--text-secondary)">
      <span className="font-mono">{value}</span> {label}
    </span>
  );
}
