export { computeManagerCareerStats, applyOutcome } from "./manager";
export {
  computeHeadToHead,
  computeAllHeadToHeads,
  currentStreak,
  longestWinStreak,
  seriesRecord,
  orientSeriesTo,
  regularSeasonOutcomes,
} from "./h2h";
export { pickSeriesExtremes } from "./seriesExtremes";
export {
  computeManagerSeasonStats,
  countMissedPlayoffs,
  findChampionshipGame,
  seasonHadPlayoffs,
} from "./season";
export { computeLeagueAggregateStats } from "./league";
export {
  computeMedianWins,
  computeSeasonMedianWins,
  medianOf,
  recordFromMedian,
} from "./median";
export {
  computeLeagueManagerSheets,
  leagueMedianEnabled,
  awardsFromSheet,
} from "./statSheet";
export { computeNotableMatchups, computeHighestWeekScore } from "./notable";
export {
  computeTopScorerInWeekRange,
  secondHalfEndWeek,
  FIRST_HALF_START_WEEK,
  FIRST_HALF_END_WEEK,
  SECOND_HALF_START_WEEK,
} from "./halfSeason";
export type { WeekRangeTopScorer } from "./halfSeason";
export { topSingleGameScores, averageSeasonPointsFor } from "./scoring";
export {
  scoreRivalry,
  enrichRivalrySeries,
  DEFAULT_MIN_RIVALRY_MEETINGS,
} from "./rivalry";
export { iterCountableSides, sidesForManager, managerHasCountableGames } from "./sides";
export {
  buildPickLineages,
  buildManagerDraftHistory,
  buildManagerDraftPickStats,
  buildManagerFirstRoundHistory,
  rosterOwnersBySeason,
} from "./draft";
export {
  computePlayoffImplications,
  detectPlayoffImplicationsSupport,
} from "./playoffImplications";
export { computeManagerTopPlayers, computeRosterPlayerPoints } from "./topPlayers";
