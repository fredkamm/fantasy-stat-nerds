import { available } from "../../shared/domain/availability";
import type { LeagueAggregateStats } from "../../shared/domain/stats";
import { winningPercentage } from "../../shared/domain/stats";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { iterCountableSides } from "./sides";
import {
  computeLeagueManagerSheets,
  type LeagueSheetManager,
  type LeagueSheetSeason,
} from "./statSheet";

export function computeLeagueAggregateStats(
  matchups: NormalizedMatchup[],
  options?: {
    winnersBracketBySeason?: Map<string, PlayoffBracketMatch[]>;
    leagueAverageMatchBySeason?: ReadonlyMap<string, boolean>;
    leagueSeasons?: LeagueSheetSeason[];
    managers?: LeagueSheetManager[];
  },
): LeagueAggregateStats {
  const managerIds = new Set<string>();
  for (const side of iterCountableSides(matchups)) {
    if (side.entry.managerId) managerIds.add(side.entry.managerId);
  }
  for (const manager of options?.managers ?? []) {
    managerIds.add(manager.managerId);
  }

  const seasons =
    options?.leagueSeasons ??
    uniqueSeasons(matchups, options?.winnersBracketBySeason);
  const managers: LeagueSheetManager[] =
    options?.managers ??
    [...managerIds].map((managerId) => ({ managerId, snapshots: [] }));

  const sheets = computeLeagueManagerSheets({
    matchups,
    leagueSeasons: seasons,
    winnersBracketBySeason: options?.winnersBracketBySeason ?? new Map(),
    leagueAverageMatchBySeason: options?.leagueAverageMatchBySeason ?? new Map(),
    managers,
  });

  const championshipsByManager: Record<string, number> = {};
  const runnerUpsByManager: Record<string, number> = {};
  const championshipSeasonsByManager: Record<string, string[]> = {};
  const runnerUpSeasonsByManager: Record<string, string[]> = {};
  const careerWinsByManager: Record<string, number> = {};
  const playoffWinsByManager: Record<string, number> = {};
  const playoffLossesByManager: Record<string, number> = {};
  const playoffWinPercentageByManager: Record<string, number | null> = {};

  for (const managerId of managerIds) {
    const sheet = sheets.get(managerId);
    championshipsByManager[managerId] = sheet?.championships ?? 0;
    runnerUpsByManager[managerId] = sheet?.runnerUpFinishes ?? 0;
    championshipSeasonsByManager[managerId] = sheet?.championshipSeasons ?? [];
    runnerUpSeasonsByManager[managerId] = sheet?.runnerUpSeasons ?? [];
    careerWinsByManager[managerId] = sheet?.h2h.wins ?? 0;
    playoffWinsByManager[managerId] = sheet?.playoff.wins ?? 0;
    playoffLossesByManager[managerId] = sheet?.playoff.losses ?? 0;
    playoffWinPercentageByManager[managerId] = sheet
      ? winningPercentage(sheet.playoff)
      : null;
  }

  let highestSingleGameScore: LeagueAggregateStats["highestSingleGameScore"] = null;
  for (const side of iterCountableSides(matchups)) {
    if (!highestSingleGameScore || side.score > highestSingleGameScore.score) {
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
    runnerUpsByManager,
    championshipSeasonsByManager,
    runnerUpSeasonsByManager,
    careerWinsByManager,
    playoffWinsByManager,
    playoffLossesByManager,
    playoffWinPercentageByManager,
    highestSingleGameScore,
    availability: available(),
  };
}

function uniqueSeasons(
  matchups: NormalizedMatchup[],
  winnersBracketBySeason?: Map<string, PlayoffBracketMatch[]>,
): LeagueSheetSeason[] {
  const seasons = new Map<string, LeagueSheetSeason>();
  for (const matchup of matchups) {
    if (!seasons.has(matchup.leagueSeasonId)) {
      seasons.set(matchup.leagueSeasonId, {
        leagueSeasonId: matchup.leagueSeasonId,
        season: matchup.season,
      });
    }
  }
  if (winnersBracketBySeason) {
    for (const leagueSeasonId of winnersBracketBySeason.keys()) {
      if (!seasons.has(leagueSeasonId)) {
        seasons.set(leagueSeasonId, { leagueSeasonId, season: null });
      }
    }
  }
  return [...seasons.values()];
}
