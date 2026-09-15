import { useParams } from "react-router";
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

  return (
    <div>
      {overview.seasonTimeline.length === 0 ? (
        <EmptyState
          title="No seasons yet"
          description="No connected seasons were found for this league."
        />
      ) : (
        <ol className="flex flex-col gap-2 sm:gap-2.5">
          {overview.seasonTimeline.map((season) => (
            <li key={season.leagueSeasonId}>
              <SeasonTimelineCard
                season={season}
                leagueId={leagueId}
                showLeagueName={showLeagueName}
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
