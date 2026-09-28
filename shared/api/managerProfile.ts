/**
 * League-scoped manager profile contracts.
 * Statistics are for this league history only — never cross-league.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { ManagerAward } from "./managerAwards";
import type { MembershipStatusDto } from "./membership";
import type { RivalryLabelDto } from "./h2h";
import type { RecordPreview } from "./overview";

type ManagerProfileCareer = {
  seasons: number;
  games: number;
  /** Regular-season H2H — same numbers as members / overview H2H. */
  wins: number;
  losses: number;
  ties: number;
  winningPercentage: number | null;
  regularSeason: RecordPreview;
  playoff: RecordPreview;
  playoffWinningPercentage: number | null;
  playoffAppearances: number;
  /** Primary seasons with a playoff field where this manager was not on the championship path. */
  missedPlayoffs: number;
  /** Extra weekly games vs league median; null when this league never used median. */
  medianRecord: RecordPreview | null;
  championships: number;
  runnerUpFinishes: number;
  /** Regular-season H2H points — same games as `regularSeason`. */
  pointsFor: number;
  pointsPerGame: number | null;
};

export type ManagerSeasonRow = {
  season: string | null;
  leagueSeasonId: string;
  /** Regular-season head-to-head vs other managers. */
  record: RecordPreview;
  playoffRecord: RecordPreview;
  /** Extra weekly results vs league median; null when this season does not use median. */
  medianRecord: RecordPreview | null;
  /** H2H plus median when median is on; otherwise the same as `record`. */
  overallRecord: RecordPreview;
  /** Only 1 (champion), 2 (runner-up), or null when unsupported. */
  finish: number | null;
  playoffAppearance: boolean;
  championship: boolean;
  runnerUp: boolean;
  /** True when this season already had a championship-path playoff field. */
  playoffField: boolean;
  status: string | null;
  /** True only for the NFL season currently in progress. */
  isCurrentSeason: boolean;
  teamName: string | null;
  displayName: string | null;
  username: string | null;
  pointsFor: number;
};

export type ManagerRosterPlayer = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  fantasyPositions: string[];
  team: string | null;
  slot: "starter" | "bench" | "unknown";
  /** Season player points for the same scoring year as `topPlayers`. */
  points: number | null;
  metadataMissing: boolean;
};

export type ManagerCurrentRoster = {
  leagueSeasonId: string;
  season: string | null;
  /** Depth-chart columns from league roster_positions. K / D/ST omitted when the league has none. */
  positions: string[];
  players: ManagerRosterPlayer[];
} | null;

export type MostRosteredPlayer = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  team: string | null;
  /** Distinct seasons this manager’s roster snapshot included the player. */
  seasonCount: number;
};

export type ManagerFirstRoundPick = {
  pickNo: number | null;
  draftSlot: number | null;
  playerId: string | null;
  fullName: string | null;
  position: string | null;
  team: string | null;
};

/** One completed draft this manager was in, with their round-1 picks (possibly none). */
export type ManagerFirstRoundDraft = {
  draftId: string;
  season: string | null;
  leagueSeasonId: string | null;
  draftType: string | null;
  picks: ManagerFirstRoundPick[];
};

export type ManagerTopPlayerSlot = "QB" | "RB" | "WR/TE";

export type ManagerTopPlayer = {
  slot: ManagerTopPlayerSlot;
  playerId: string;
  fullName: string | null;
  position: string | null;
  team: string | null;
  points: number;
  weeks: number;
};

export type ManagerTopPlayers = {
  season: string | null;
  basis: "current_season" | "previous_season";
  players: ManagerTopPlayer[];
} | null;

/** One oriented series for the manager profile Rivals tab. */
export type ManagerRivalrySeries = {
  managerAId: string;
  managerBId: string;
  displayNameB: string | null;
  usernameB: string | null;
  membershipStatus: MembershipStatusDto;
  /** Regular-season meetings. */
  games: number;
  winsForA: number;
  winsForB: number;
  ties: number;
  winPercentageForA: number | null;
  currentStreak: string | null;
  playoffMeetings: number;
  playoffRecord: RecordPreview;
  rivalryLabel: RivalryLabelDto;
};

export type ManagerH2hPreview = {
  /** All regular-season (or playoff-only) series vs other managers, most meetings first. */
  series: ManagerRivalrySeries[];
  /** Softest regular-season mark (highest win rate, min 4 games). */
  softSpot: ManagerRivalrySeries | null;
  /** Toughest regular-season mark (lowest win rate, min 4 games). */
  nemesis: ManagerRivalrySeries | null;
};

/** Public sneak peek. The full profile stays behind sign-in. */
export type ManagerProfilePreviewResponse = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  membershipStatus: MembershipStatusDto;
  teamName: string | null;
  seasonsParticipated: string[];
  awards: ManagerAward[];
  career: ManagerProfileCareer;
  latestSeason: ManagerSeasonRow | null;
  seasonCount: number;
};

export type ManagerProfileResponse = {
  league: DiscoveryLeagueCard;
  managerId: string;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  membershipStatus: MembershipStatusDto;
  teamName: string | null;
  seasonsParticipated: string[];
  championships: number;
  awards: ManagerAward[];
  career: ManagerProfileCareer;
  seasonHistory: ManagerSeasonRow[];
  currentRoster: ManagerCurrentRoster;
  /** Best QB / RB / WR-or-TE on the current roster — used for the collapsed roster preview. */
  topPlayers: ManagerTopPlayers;
  h2hPreview: ManagerH2hPreview;
  /** First-round picks by draft this manager was in (newest first). Empty picks = no 1st. */
  firstRoundDrafts: ManagerFirstRoundDraft[];
  /** Top players by season-roster observations in this league (max 5). */
  mostRosteredPlayers: MostRosteredPlayer[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
