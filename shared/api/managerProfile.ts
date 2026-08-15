/**
 * League-scoped manager profile contracts.
 * Statistics are for this league history only — never cross-league.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { ManagerSeasonSnapshotDto, MembershipStatusDto } from "./membership";
import type { RecordPreview, RivalryPreview } from "./overview";

export type ManagerProfileCareer = {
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
  pointsFor: number;
  pointsPerGame: number | null;
};

export type ManagerSeasonRow = {
  season: string | null;
  leagueSeasonId: string;
  record: RecordPreview;
  playoffRecord: RecordPreview;
  /** Only 1 (champion), 2 (runner-up), or null when unsupported. */
  finish: number | null;
  playoffAppearance: boolean;
  championship: boolean;
  runnerUp: boolean;
  teamName: string | null;
  displayName: string | null;
  pointsFor: number;
};

export type ManagerRosterPlayer = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  team: string | null;
  slot: "starter" | "bench" | "unknown";
  metadataMissing: boolean;
};

export type ManagerCurrentRoster = {
  leagueSeasonId: string;
  season: string | null;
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
  nameHistory: ManagerSeasonSnapshotDto[];
  career: ManagerProfileCareer;
  seasonHistory: ManagerSeasonRow[];
  currentRoster: ManagerCurrentRoster;
  h2hPreview: {
    mostPlayed: RivalryPreview[];
    closest: RivalryPreview[];
    playoffOpponents: RivalryPreview[];
  };
  /** Top players by season-roster observations in this league (max 3). */
  mostRosteredPlayers: MostRosteredPlayer[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
