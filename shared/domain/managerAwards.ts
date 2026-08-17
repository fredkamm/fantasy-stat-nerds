import type { ManagerAward } from "../api/managerAwards";

function newestFirst(years: readonly string[]): string[] {
  return [...years].sort((a, b) => b.localeCompare(a));
}

/** Compact award list for UI — omit kinds the manager has not earned. */
export function buildManagerAwards(input: {
  championships: number;
  championshipSeasons: readonly string[];
  runnerUpFinishes: number;
  runnerUpSeasons: readonly string[];
  scoringTitles: number;
  scoringTitleSeasons: readonly string[];
}): ManagerAward[] {
  const awards: ManagerAward[] = [];
  if (input.championships > 0) {
    awards.push({
      kind: "champion",
      count: input.championships,
      seasons: newestFirst(input.championshipSeasons),
    });
  }
  if (input.runnerUpFinishes > 0) {
    awards.push({
      kind: "runnerUp",
      count: input.runnerUpFinishes,
      seasons: newestFirst(input.runnerUpSeasons),
    });
  }
  if (input.scoringTitles > 0) {
    awards.push({
      kind: "scoringTitle",
      count: input.scoringTitles,
      seasons: newestFirst(input.scoringTitleSeasons),
    });
  }
  return awards;
}
