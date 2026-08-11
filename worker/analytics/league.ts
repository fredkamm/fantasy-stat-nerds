import { available } from "../../shared/domain/availability";
import type { LeagueAggregateStats } from "../../shared/domain/stats";
import { winningPercentage } from "../../shared/domain/stats";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { computeManagerCareerStats } from "./manager";
import { computeManagerSeasonStats } from "./season";
import { iterCountableSides } from "./sides";

export function computeLeagueAggregateStats(
  matchups: NormalizedMatchup[],
  options?: { winnersBracketBySeason?: Map<string, PlayoffBracketMatch[]> },
): LeagueAggregateStats {
  const managerIds = new Set<string>();
  for (const side of iterCountableSides(matchups)) {
    if (side.entry.managerId) managerIds.add(side.entry.managerId);
  }

  const championshipsByManager: Record<string, number> = {};
  const careerWinsByManager: Record<string, number> = {};
  const playoffWinsByManager: Record<string, number> = {};
  const playoffWinPercentageByManager: Record<string, number | null> = {};

  for (const managerId of managerIds) {
    const career = computeManagerCareerStats(matchups, managerId);
    careerWinsByManager[managerId] = career.wins;
    playoffWinsByManager[managerId] = career.playoff.wins;
    playoffWinPercentageByManager[managerId] = winningPercentage(career.playoff);
    championshipsByManager[managerId] = 0;
  }

  // Championship counts by season tip brackets when provided.
  if (options?.winnersBracketBySeason) {
    for (const [leagueSeasonId, bracket] of options.winnersBracketBySeason) {
      const seasonMatchups = matchups.filter((m) => m.leagueSeasonId === leagueSeasonId);
      for (const managerId of managerIds) {
        const seasonStats = computeManagerSeasonStats(seasonMatchups, managerId, {
          winnersBracket: bracket,
        });
        if (seasonStats.championship) {
          championshipsByManager[managerId] =
            (championshipsByManager[managerId] ?? 0) + 1;
        }
      }
    }
  }

  let highestSingleGameScore: LeagueAggregateStats["highestSingleGameScore"] = null;
  for (const side of iterCountableSides(matchups)) {
    if (
      !highestSingleGameScore ||
      side.score > highestSingleGameScore.score
    ) {
      highestSingleGameScore = {
        managerId: side.entry.managerId,
        score: side.score,
        week: side.matchup.week,
        season: side.matchup.season,
      };
    }
  }

  return {
    championshipsByManager,
    careerWinsByManager,
    playoffWinsByManager,
    playoffWinPercentageByManager,
    highestSingleGameScore,
    availability: available(),
  };
}
