import { Badge } from "../ui/Badge";
import { Breadcrumb } from "./Breadcrumb";
import { focusUserLeaguesPath } from "../../lib/discovery/focusUser";
import { countLabel } from "../../lib/format/count";
import type { LeagueTypeLabel } from "../../lib/format/leagueType";
import { formatSeasonSpan } from "../../lib/format/seasons";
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
      <div className="flex flex-wrap items-center gap-2">
        {leagueType ? (
          <span className="rounded-md border border-(--accent)/50 px-2.5 py-1 text-xs font-medium text-(--accent)">
            {leagueType}
          </span>
        ) : (
          <Badge>Format unknown</Badge>
        )}
        {overview ? (
          <Badge>{countLabel(overview.membershipCounts.current, "team")}</Badge>
        ) : null}
        <Badge>{seasonLabel}</Badge>
      </div>
    </div>
  );
}
