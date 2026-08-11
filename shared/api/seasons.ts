/**
 * Public playoff history + season detail contracts — league-scoped only.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { RecordPreview } from "./overview";

export type SeasonManagerRef = {
  managerId: string | null;
  displayName: string | null;
  username: string | null;
  rosterSlotId: number | null;
  franchiseId: string | null;
  teamName: string | null;
};

export type SeasonListItem = {
  season: string | null;
  leagueSeasonId: string;
  name: string | null;
  status: string | null;
  isCurrentSeason: boolean;
  leagueSize: number | null;
  playoffSize: number | null;
  champion: SeasonManagerRef | null;
  runnerUp: SeasonManagerRef | null;
  winnersBracketGames: number | null;
  losersBracketGames: number | null;
  matchupWeekCount: number | null;
  bracketAvailable: boolean;
};

export type PlayoffLeaderboardRow = {
  manager: SeasonManagerRef;
  playoffAppearances: number;
  /** Appearances / seasons participated in this league history (null if no seasons). */
  playoffAppearancePercentage: number | null;
  playoffGames: number;
  playoffWins: number;
  playoffLosses: number;
  playoffTies: number;
  playoffWinningPercentage: number | null;
  championships: number;
  runnerUpFinishes: number;
  /** True when playoffGames meets the documented minimum sample. */
  sampleMet: boolean;
};

export type SeasonsHubResponse = {
  league: DiscoveryLeagueCard;
  playoffLeaderboard: PlayoffLeaderboardRow[];
  playoffSampleMinimum: number;
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};

export type SeasonStandingRow = {
  manager: SeasonManagerRef;
  regularSeason: RecordPreview;
  pointsFor: number;
  pointsAgainst: number;
  playoffAppearance: boolean;
  finish: number | null;
  championship: boolean;
  runnerUp: boolean;
};

export type SeasonBracketGameDto = {
  round: number | null;
  match: number | null;
  placement: number | null;
  bracket: "winners" | "losers";
  team1: SeasonManagerRef | null;
  team2: SeasonManagerRef | null;
  winner: SeasonManagerRef | null;
  loser: SeasonManagerRef | null;
  isChampionship: boolean;
};

export type SeasonBracketRoundDto = {
  round: number | null;
  label: string;
  games: SeasonBracketGameDto[];
};

export type SeasonMatchupSideDto = {
  manager: SeasonManagerRef;
  score: number | null;
  rosterSlotId: number | null;
};

export type SeasonWeekMatchupDto = {
  week: number;
  matchupPairId: number | null;
  stage: string;
  kind: string;
  completed: boolean;
  countsAsGame: boolean;
  home: SeasonMatchupSideDto | null;
  away: SeasonMatchupSideDto | null;
  outcomeForHome: string;
  margin: number | null;
  detailPath: string;
};

export type SeasonWeekGroupDto = {
  week: number;
  stage: string;
  matchups: SeasonWeekMatchupDto[];
};

export type SeasonNotableDto = {
  label: string;
  week: number;
  matchupPairId: number | null;
  homeLabel: string;
  awayLabel: string;
  homeScore: number;
  awayScore: number;
  detailPath: string;
};

export type SeasonDetailResponse = {
  league: DiscoveryLeagueCard;
  season: SeasonListItem;
  summary: {
    regularSeasonGames: number;
    playoffGames: number;
    consolationGames: number;
  };
  standings: SeasonStandingRow[];
  playoffTeams: SeasonManagerRef[];
  champion: SeasonManagerRef | null;
  runnerUp: SeasonManagerRef | null;
  bracket: {
    available: boolean;
    winnersRounds: SeasonBracketRoundDto[];
    losersRounds: SeasonBracketRoundDto[];
    table: SeasonBracketGameDto[];
  };
  weeks: SeasonWeekGroupDto[];
  notables: SeasonNotableDto[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};

export type MatchupPlayerScoreDto = {
  playerId: string;
  points: number | null;
  isStarter: boolean;
};

export type MatchupDetailResponse = {
  league: DiscoveryLeagueCard;
  season: string | null;
  leagueSeasonId: string;
  week: number;
  matchupPairId: number | null;
  stage: string;
  kind: string;
  completed: boolean;
  countsAsGame: boolean;
  home: SeasonMatchupSideDto | null;
  away: SeasonMatchupSideDto | null;
  winnerManagerId: string | null;
  margin: number | null;
  playoffSignificance: {
    isPlayoff: boolean;
    isConsolation: boolean;
    isChampionshipMeeting: boolean;
    isEliminationMeeting: boolean;
  };
  h2hSeries: {
    managerAId: string | null;
    managerBId: string | null;
    games: number;
    winsForA: number;
    winsForB: number;
    ties: number;
    playoffGames: number;
    seriesPath: string | null;
  } | null;
  homePlayers: MatchupPlayerScoreDto[];
  awayPlayers: MatchupPlayerScoreDto[];
  seasonPath: string;
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
