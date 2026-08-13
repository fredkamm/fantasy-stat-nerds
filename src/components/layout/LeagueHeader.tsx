import { Badge } from "../ui/Badge";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

type LeagueHeaderProps = {
  name: string;
  /** Tip / selected league season year (fallback before overview loads). */
  season: string;
  scoring: string;
};

export function LeagueHeader({ name, season, scoring }: LeagueHeaderProps) {
  const { overview } = useLeagueOverview();

  const seasonLabel = overview
    ? formatSeasonSpan(
        overview.seasonTimeline
          .map((entry) => entry.season)
          .filter((value): value is string => Boolean(value)),
      ) || season
    : season;

  return (
    <div className="mb-4 space-y-3 border-b border-(--border) pb-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-[0.14em] text-(--accent) uppercase">
          League
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="accent">{seasonLabel}</Badge>
        {overview ? <Badge>{formatLeagueAge(overview.seasonsTracked)}</Badge> : null}
        <Badge>{scoring}</Badge>
        {overview ? (
          <>
            <Badge>{overview.membershipCounts.current} members</Badge>
            <Badge>
              {overview.totalHistoricalMatchups.toLocaleString()} matchups
            </Badge>
          </>
        ) : null}
      </div>
    </div>
  );
}
