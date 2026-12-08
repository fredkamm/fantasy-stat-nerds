import { useParams } from "react-router";
import type { OverviewSeasonResult } from "../../../shared/api/overview";
import { SeasonTimelineCard } from "../../components/league/SeasonTimelineCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function LeagueSeasonsPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();

  if (loading) return <LoadingState label="Loading seasons" />;
  if (error) {
    return <ErrorState title="Couldn't load seasons" message={error} onRetry={reload} />;
  }
  if (!overview) return null;

  const names = new Set(
    overview.seasonTimeline
      .map((season) => season.name)
      .filter((name): name is string => Boolean(name)),
  );
  const showLeagueName = names.size > 1;
  const playoffTeamsVary =
    new Set(overview.seasonTimeline.map((season) => season.playoffTeams)).size > 1;
  const resultsBySeason = new Map<string, OverviewSeasonResult>();
  for (const result of overview.seasonResults) {
    if (result.season && !resultsBySeason.has(result.season)) {
      resultsBySeason.set(result.season, result);
    }
  }
  const seasons = overview.seasonTimeline;

  return (
    <div>
      {seasons.length === 0 ? (
        <EmptyState
          title="No seasons yet"
          description="No connected seasons were found for this league."
        />
      ) : (
        <ol>
          {seasons.map((season, index) => (
            <li key={season.leagueSeasonId}>
              <SeasonTimelineCard
                season={season}
                leagueId={leagueId}
                showLeagueName={showLeagueName}
                playoffTeamsVary={playoffTeamsVary}
                result={season.season ? resultsBySeason.get(season.season) : undefined}
                managers={overview.managers}
                first={index === 0}
                last={index === seasons.length - 1}
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
