import type { DiscoveryLeagueCard } from "../../../../shared/api/discovery";

export function pickSidebarLeagues(
  leagues: DiscoveryLeagueCard[],
  currentLeagueId: string | null,
  max = 3,
): { shown: DiscoveryLeagueCard[]; moreCount: number } {
  if (max < 1) return { shown: [], moreCount: leagues.length };
  if (leagues.length <= max) return { shown: leagues, moreCount: 0 };

  const head = leagues.slice(0, max);
  const moreCount = leagues.length - max;
  if (!currentLeagueId) return { shown: head, moreCount };

  const currentIndex = leagues.findIndex(
    (league) => league.leagueSeasonId === currentLeagueId,
  );
  if (currentIndex < max) return { shown: head, moreCount };

  const current = leagues[currentIndex];
  if (!current) return { shown: head, moreCount };
  return { shown: [...head.slice(0, max - 1), current], moreCount };
}
