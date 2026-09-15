import type { DataAvailability, MaybeValue } from "./availability";
import { valueOf } from "./availability";
import type { ManagerId } from "./ids";
import type { MatchupStage, NormalizedMatchup } from "./matchup";

export type PlayerShare = {
  playerId: string;
  /** Distinct current leagues where the manager owns this player (one share per league). */
  shareCount: number;
  leagueSeasonIds: string[];
  positions: string[];
  /** shareCount / leaguesInScope when denominator known. */
  portfolioPercentage: number | null;
};

export type UserPortfolio = {
  managerId: ManagerId;
  shares: PlayerShare[];
  availability: DataAvailability;
};

export type RecordLine = {
  wins: number;
  losses: number;
  ties: number;
};

export type RecordLineMaybe = {
  wins: MaybeValue<number>;
  losses: MaybeValue<number>;
  ties: MaybeValue<number>;
};

export function emptyRecord(): RecordLine {
  return { wins: 0, losses: 0, ties: 0 };
}

export function combineRecords(a: RecordLine, b: RecordLine): RecordLine {
  return {
    wins: a.wins + b.wins,
    losses: a.losses + b.losses,
    ties: a.ties + b.ties,
  };
}

export function winningPercentage(record: RecordLine): number | null {
  const games = record.wins + record.losses + record.ties;
  if (games === 0) return null;
  return (record.wins + 0.5 * record.ties) / games;
}

export type ManagerCareerStats = {
  managerId: ManagerId;
  games: number;
  wins: number;
  losses: number;
  ties: number;
  winningPercentage: number | null;
  regularSeason: RecordLine;
  playoff: RecordLine;
  /** Countable games are regular-season H2H plus winners-bracket playoffs. */
  pointsFor: number;
  pointsAgainst: number;
  /** Regular-season H2H points — same games as `regularSeason`. */
  regularSeasonPointsFor: number;
  regularSeasonPointsAgainst: number;
  pointsPerGame: number | null;
  averageMargin: number | null;
  availability: DataAvailability;
};

export type PlayoffStats = {
  managerId: ManagerId;
  playoff: RecordLine;
  championships: MaybeValue<number>;
  availability: DataAvailability;
};

export type RivalryMeeting = {
  season: string | null;
  week: number;
  stage: MatchupStage;
  leagueSeasonId: string;
  matchupPairId: number | null;
  managerAScore: number;
  managerBScore: number;
  outcomeForA: MatchupOutcomeForSide;
};

export type MatchupOutcomeForSide = "win" | "loss" | "tie";

export type RivalryResult = {
  managerAId: ManagerId;
  managerBId: ManagerId;
  games: number;
  winsForA: number;
  winsForB: number;
  ties: number;
  regularSeason: RecordLine;
  playoff: RecordLine;
  pointsForA: number;
  pointsForB: number;
  pointDifferentialForA: number;
  averageScoreForA: number | null;
  averageScoreForB: number | null;
  averageMarginForA: number | null;
  currentStreakForA: string | null;
  longestWinStreakForA: number;
  longestWinStreakForB: number;
  meetings: RivalryMeeting[];
  availability: DataAvailability;
};

export type ManagerSeasonStats = {
  managerId: ManagerId;
  season: string | null;
  leagueSeasonId: string;
  record: RecordLine;
  playoffRecord: RecordLine;
  pointsFor: number;
  pointsAgainst: number;
  playoffAppearance: boolean;
  championship: boolean;
  runnerUp: boolean;
  finish: number | null;
  availability: DataAvailability;
};

export type LeagueAggregateStats = {
  championshipsByManager: Record<string, number>;
  runnerUpsByManager: Record<string, number>;
  championshipSeasonsByManager: Record<string, string[]>;
  runnerUpSeasonsByManager: Record<string, string[]>;
  /** Regular-season H2H wins — same source as overview / members / profile. */
  careerWinsByManager: Record<string, number>;
  playoffWinsByManager: Record<string, number>;
  playoffLossesByManager: Record<string, number>;
  playoffWinPercentageByManager: Record<string, number | null>;
  highestSingleGameScore: {
    managerId: ManagerId | null;
    score: number;
    week: number;
    season: string | null;
  } | null;
  availability: DataAvailability;
};

export type NotableMatchups = {
  closestGame: NormalizedMatchup | null;
  largestMargin: NormalizedMatchup | null;
  highestWinningScore: NormalizedMatchup | null;
  lowestWinningScore: NormalizedMatchup | null;
};

export function recordToMaybe(record: RecordLine): RecordLineMaybe {
  return {
    wins: valueOf(record.wins),
    losses: valueOf(record.losses),
    ties: valueOf(record.ties),
  };
}
