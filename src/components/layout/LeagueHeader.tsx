import { Badge } from "../ui/Badge";
import { Breadcrumb } from "./Breadcrumb";
import { focusUserLeaguesPath } from "../../lib/discovery/focusUser";
import { leagueTypeTone, type LeagueTypeLabel } from "../../lib/format/leagueType";
import { formatLeagueAge, formatSeasonSpan } from "../../lib/format/seasons";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

type LeagueHeaderProps = {
  name: string;
  /** Tip / selected league season year (fallback before overview loads). */
  season: string;
  leagueType: LeagueTypeLabel | null;
};

export function LeagueHeader({ name, season, leagueType }: LeagueHeaderProps) {
  const { overview } = useLeagueOverview();
  const leaguesPath = focusUserLeaguesPath();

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
        <Breadcrumb
          items={[
            leaguesPath
              ? { label: "Leagues", to: leaguesPath }
              : { label: "Search", to: "/" },
            { label: name },
          ]}
        />
        <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        {leagueType ? (
          <Badge tone={leagueTypeTone(leagueType)}>{leagueType}</Badge>
        ) : (
          <Badge>Format unknown</Badge>
        )}
        <Badge tone="accent">{seasonLabel}</Badge>
        {overview ? (
          <>
            <Badge>{formatLeagueAge(overview.seasonsTracked)}</Badge>
            <Badge>{overview.membershipCounts.current} members</Badge>
          </>
        ) : null}
      </div>
    </div>
  );
}
