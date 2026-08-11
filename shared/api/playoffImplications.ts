/**
 * Current-season playoff qualification implications — record-first, no invented certainty.
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { SeasonManagerRef } from "./seasons";

export type PlayoffQualificationStatus =
  | "clinched"
  | "eliminated"
  | "controls_own_path"
  | "requires_help"
  | "still_alive";

export type PlayoffTiebreakMode = "points_for_then_against" | "unknown";

export type PlayoffImplicationsSupport =
  | "supported"
  | "unsupported"
  | "partial";

export type PlayoffImplicationTeamDto = {
  manager: SeasonManagerRef;
  position: number | null;
  record: { wins: number; losses: number; ties: number };
  pointsFor: number;
  pointsAgainst: number;
  gamesRemaining: number;
  status: PlayoffQualificationStatus;
  /** Inclusive seed band from record ranking across scenarios; null when not defensible. */
  possibleSeedMin: number | null;
  possibleSeedMax: number | null;
  seedRangeTiebreakDependent: boolean;
  minPossibleWins: number;
  maxPossibleWins: number;
  notes: string[];
};

export type PlayoffWhatMattersItem = {
  week: number;
  home: SeasonManagerRef;
  away: SeasonManagerRef;
  explanation: string;
};

export type PlayoffImplicationsResponse = {
  league: DiscoveryLeagueCard;
  season: string | null;
  leagueSeasonId: string;
  support: PlayoffImplicationsSupport;
  unsupportedReason: string | null;
  currentWeek: number | null;
  completedWeek: number | null;
  remainingRegularWeeks: number[];
  playoffWeekStart: number | null;
  playoffSlots: number | null;
  tiebreakMode: PlayoffTiebreakMode;
  tiebreakDisclosure: string;
  scheduleKnown: boolean;
  scenariosEvaluated: number | null;
  enumerationCapped: boolean;
  teams: PlayoffImplicationTeamDto[];
  whatMattersThisWeek: PlayoffWhatMattersItem[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
