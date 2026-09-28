import { useEffect } from "react";
import type { LeagueOverviewResponse } from "../../../../shared/api/overview";
import { useLeagueOverview } from "../../../lib/league/useLeagueOverview";
import { useLeagueChrome, useSetLeagueChrome, type LeagueChrome } from "./leagueChrome";

function earliestSeason(overview: LeagueOverviewResponse): string | null {
  return (
    overview.seasonTimeline
      .map((entry) => entry.season)
      .filter((season): season is string => Boolean(season))
      .sort()[0] ?? null
  );
}

function withFirstSeason(
  league: LeagueChrome,
  firstSeason: string | null,
): LeagueChrome | null {
  if (league.firstSeason === firstSeason) return null;
  return { ...league, firstSeason };
}

/** Copies the earliest season off the overview the shell already loads. */
export function PublishFirstSeason({ leagueId }: { leagueId: string }) {
  const { overview } = useLeagueOverview();
  const league = useLeagueChrome();
  const setLeagueChrome = useSetLeagueChrome();

  useEffect(() => {
    if (!overview || !league || league.leagueId !== leagueId) return;
    const next = withFirstSeason(league, earliestSeason(overview));
    if (!next) return;
    queueMicrotask(() => setLeagueChrome(next));
  }, [overview, league, leagueId, setLeagueChrome]);

  return null;
}
