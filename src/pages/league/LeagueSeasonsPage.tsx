import { useParams } from "react-router";
import { SeasonTimelineCard } from "../../components/league/SeasonTimelineCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { useLeagueOverview } from "../../lib/league/useLeagueOverview";

export function LeagueSeasonsPage() {
  const { leagueId = "" } = useParams();
  const { overview, error, loading, reload } = useLeagueOverview();

  if (loading) return <LoadingState label="Loading seasons" />;
  if (error) {
    return <ErrorState title="Couldn't load seasons" message={error} onRetry={reload} />;
  }
  if (!overview) return null;

  return (
    <div className="space-y-6">
      <SectionHeader title="Seasons" />
      {overview.seasonTimeline.length === 0 ? (
        <EmptyState
          title="No seasons yet"
          description="No connected seasons were found for this league."
        />
      ) : (
        <ol className="space-y-3">
          {overview.seasonTimeline.map((season) => (
            <li key={season.leagueSeasonId}>
              <SeasonTimelineCard season={season} leagueId={leagueId} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
