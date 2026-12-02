/**
 * Public H2H / rivalry contracts — league-scoped only.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { RecordPreview } from "./overview";

export type RivalryLabelDto =
  | "Strong Rivalry"
  | "Rivalry"
  | "Competitive Series"
  | "One-Sided Series"
  | "Insufficient History";

export type RivalryScoreDto = {
  competitiveness: number;
  volume: number;
  playoffPresence: number;
  playoffCompetitiveness: number;
  stakes: number;
  scoreCompetitiveness: number;
  weightedScore: number;
  qualifies: boolean;
  label: RivalryLabelDto;
  reasons: string[];
  minMeetings: number;
};

export type H2hMeetingDto = {
  season: string | null;
  week: number;
  leagueSeasonId: string;
  matchupPairId: number | null;
  stage: string;
  managerAScore: number;
  managerBScore: number;
  outcomeForA: "win" | "loss" | "tie";
  margin: number;
  combined: number;
  isChampionshipMeeting: boolean;
  isEliminationMeeting: boolean;
};

export type H2hManagerOption = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  membershipStatus: "current" | "former" | "unresolved";
};

/** Public sneak peek. The full series and board stay behind sign-in. */
export type H2hPreviewResponse = {
  managerA: H2hManagerOption;
  managerB: H2hManagerOption;
  overall: {
    winsForA: number;
    winsForB: number;
    ties: number;
    /** Points scored across regular and playoff meetings. */
    pointsForA: number;
    pointsForB: number;
    /** Highest single-game score across regular and playoff meetings. */
    highScoreA: number | null;
    highScoreB: number | null;
  };
  rivalry: RivalryScoreDto;
  regularSeason: {
    record: RecordPreview;
    meetings: number;
  };
  playoffs: {
    record: RecordPreview;
  };
  currentStreakForA: string | null;
  regularPointDifferential: number;
  latestMeeting: H2hMeetingDto | null;
  meetingCount: number;
};

export type H2hSeriesResponse = {
  league: DiscoveryLeagueCard;
  managerA: H2hManagerOption;
  managerB: H2hManagerOption;
  overall: {
    meetings: number;
    winsForA: number;
    winsForB: number;
    ties: number;
    winPercentageForA: number | null;
    pointsForA: number;
    pointsForB: number;
    pointDifferentialForA: number;
  };
  regularSeason: {
    record: RecordPreview;
    meetings: number;
  };
  playoffs: {
    record: RecordPreview;
    meetings: number;
  };
  series: {
    currentStreakForA: string | null;
    mostRecent: H2hMeetingDto | null;
    closestGame: H2hMeetingDto | null;
    biggestWinForA: H2hMeetingDto | null;
    biggestWinForB: H2hMeetingDto | null;
    highestCombined: H2hMeetingDto | null;
  };
  rivalry: RivalryScoreDto;
  meetings: H2hMeetingDto[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};

export type H2hBoardRow = {
  opponent: H2hManagerOption;
  meetings: number;
  wins: number;
  losses: number;
  ties: number;
  playoffMeetings: number;
  playoffRecord: RecordPreview;
  currentStreak: string | null;
  rivalry: RivalryScoreDto;
};

export type H2hBoardSort =
  | "strongest_rivalry"
  | "closest_record"
  | "most_meetings"
  | "most_playoff_meetings"
  | "largest_advantage";

export type H2hBoardResponse = {
  league: DiscoveryLeagueCard;
  focus: H2hManagerOption;
  sort: H2hBoardSort;
  rows: H2hBoardRow[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
