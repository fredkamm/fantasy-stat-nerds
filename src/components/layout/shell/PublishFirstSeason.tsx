import { useEffect } from "react";
import type { LeagueOverviewResponse } from "../../../../shared/api/overview";
import { useLeagueOverview } from "../../../lib/league/useLeagueOverview";
import { useSetLeagueChrome, type LeagueChrome } from "./leagueChrome";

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
  const setLeagueChrome = useSetLeagueChrome();

  useEffect(() => {
    if (!overview) return;
    const firstSeason = earliestSeason(overview);
    setLeagueChrome((current) => {
      if (!current || current.leagueId !== leagueId) return current;
      return withFirstSeason(current, firstSeason) ?? current;
    });
  }, [overview, leagueId, setLeagueChrome]);

  return null;
}
