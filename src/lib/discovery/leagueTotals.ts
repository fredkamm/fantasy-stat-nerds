import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";

export function sumChampionships(leagues: DiscoveryLeagueCard[]): number {
  let total = 0;
  for (const league of leagues) {
    total += league.championships ?? 0;
  }
  return total;
}

export function sumRunnerUps(leagues: DiscoveryLeagueCard[]): number {
  let total = 0;
  for (const league of leagues) {
    total += league.runnerUpFinishes ?? 0;
  }
  return total;
}

/** Distinct Sleeper season years this manager appeared on a roster. */
export function countParticipationYears(leagues: DiscoveryLeagueCard[]): number {
  const years = new Set<string>();
  for (const league of leagues) {
    for (const season of league.participationSeasons ?? []) {
      if (season.trim()) years.add(season.trim());
    }
  }
  return years.size;
}
