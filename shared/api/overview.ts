/**
 * Public Worker ↔ SPA contracts for league overview + member directory.
 * Request-scoped analytics from live Sleeper history — not persisted.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { ManagerAward } from "./managerAwards";
import type { AssembledSeasonSummary, HistoryRequestSummary } from "./history";
import type { ResolvedFranchiseDto, VacantRosterDto } from "./membership";

export type RecordPreview = {
  wins: number;
  losses: number;
  ties: number;
};

type LeaderboardEntry = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  value: number;
};

/** Current-member wins row with tenure / playoff-appearance context. */
export type WinsLeaderboardEntry = LeaderboardEntry & {
  seasons: number;
  playoffAppearances: number;
  /** Full W-L-T for this board (H2H, median, or playoff). */
  record: RecordPreview;
};

/** Ranked championship / runner-up row — includes both finish counts and years. */
export type FinishLeaderboardEntry = LeaderboardEntry & {
  championships: number;
  runnerUpFinishes: number;
  /** Season years for this board (titles on championships, runner-up years on runner-ups). */
  seasons: string[];
};

export type HighScoreLeaderboardEntry = LeaderboardEntry & {
  week: number;
  season: string | null;
};

export type ScoringAverageEntry = LeaderboardEntry & {
  seasons: number;
};

export type RivalryPreview = {
  managerAId: string;
  managerBId: string;
  displayNameA: string | null;
  displayNameB: string | null;
  games: number;
  winsForA: number;
  winsForB: number;
  ties: number;
};

export type ChampionPreview = {
  season: string | null;
  leagueSeasonId: string;
  managerId: string | null;
  displayName: string | null;
  username: string | null;
};

/** One season's champion, that season's regular-season record, and the runner-up. */
export type OverviewSeasonResult = {
  season: string | null;
  championName: string | null;
  championRecord: RecordPreview | null;
  runnerUpName: string | null;
};

export type DirectoryManagerCard = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  teamName: string | null;
  membershipStatus: "current" | "former" | "unresolved";
  seasons: string[];
  /** Regular-season head-to-head vs other managers (not vs league median, not playoffs). */
  careerRecord: RecordPreview;
  /** Extra weekly games vs league median; null when this league never used median. */
  medianRecord: RecordPreview | null;
  /** Winners-bracket / playoff-stage games only — excludes losers/consolation. */
  playoffRecord: RecordPreview;
  /** Seasons with participation but no playoff appearance. */
  missedPlayoffs: number;
  championships: number;
  /** Champion, runner-up, and top-scorer marks for this league history. */
  awards: ManagerAward[];
  coOwnerSeasons: string[];
};

export type LeagueOverviewResponse = {
  league: DiscoveryLeagueCard;
  seasonsTracked: number;
  currentSeasonStatus: string | null;
  membershipCounts: {
    current: number;
    former: number;
  };
  playoffHistory: {
    seasonsWithPlayoffs: number;
    totalPlayoffGames: number;
  };
  latestChampion: ChampionPreview | null;
  latestRunnerUp: ChampionPreview | null;
  leaderboards: {
    championships: FinishLeaderboardEntry[];
    runnerUps: FinishLeaderboardEntry[];
    /** Regular-season head-to-head vs other managers (same numbers as member cards). */
    careerWins: WinsLeaderboardEntry[];
    medianWins: WinsLeaderboardEntry[];
    playoffWins: WinsLeaderboardEntry[];
    playoffLosses: WinsLeaderboardEntry[];
    highestScores: HighScoreLeaderboardEntry[];
    seasonScoring: ScoringAverageEntry[];
  };
  /** True when any connected season has Sleeper league_average_match enabled. */
  leagueMedianEnabled: boolean;
  /** Newest season first. */
  seasonResults: OverviewSeasonResult[];
  seasonTimeline: AssembledSeasonSummary[];
  managers: DirectoryManagerCard[];
  franchises: ResolvedFranchiseDto[];
  vacantRosters: VacantRosterDto[];
  warnings: string[];
  partialData: boolean;
  analyticsAvailable: boolean;
  requestSummary: HistoryRequestSummary;
  chainStoppedReason: string | null;
};
