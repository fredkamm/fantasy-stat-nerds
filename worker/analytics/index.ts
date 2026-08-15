export { computeManagerCareerStats, applyOutcome } from "./manager";
export { computeHeadToHead, computeAllHeadToHeads, currentStreak, longestWinStreak } from "./h2h";
export { computeManagerSeasonStats, findChampionshipGame } from "./season";
export { computeLeagueAggregateStats } from "./league";
export { computeMedianWins, medianOf } from "./median";
export { computeNotableMatchups } from "./notable";
export {
  scoreRivalry,
  enrichRivalrySeries,
  DEFAULT_MIN_RIVALRY_MEETINGS,
} from "./rivalry";
export { iterCountableSides, sidesForManager } from "./sides";
export {
  buildPickLineages,
  buildManagerDraftHistory,
  buildManagerDraftPickStats,
} from "./draft";
export {
  computePlayoffImplications,
  detectPlayoffImplicationsSupport,
} from "./playoffImplications";
