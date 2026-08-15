import type { DataAvailability, MaybeValue } from "./availability";
import type { FranchiseId, LeagueSeasonId, ManagerId, PlayerId, RosterSlotId } from "./ids";

export type MatchupEntry = {
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  week: number;
  rosterSlotId: RosterSlotId;
  matchupPairId: number | null;
  managerId: ManagerId | null;
  franchiseId: FranchiseId | null;
  /** Effective fantasy points after custom override rules. */
  points: MaybeValue<number>;
  /** Raw Sleeper `points` when present (may differ from effective). */
  sourcePoints: number | null;
  /** Raw Sleeper `custom_points` when explicitly supplied (0 is valid). */
  customPoints: number | null;
  starterIds: string[];
  playerIds: string[];
  /** Parallel to starterIds when Sleeper supplies starters_points. */
  starterPoints: Array<number | null>;
  /** Per-player fantasy points when Sleeper supplies players_points. */
  playersPoints: Record<string, number | null> | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type MatchupOutcome = "win" | "loss" | "tie" | "unavailable";

export type MatchupPairKind =
  | "two_team"
  | "bye"
  | "incomplete"
  | "malformed"
  | "unknown";

export type MatchupStage = "regular" | "playoffs" | "consolation" | "unknown";

export type NormalizedMatchup = {
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  week: number;
  matchupPairId: number | null;
  kind: MatchupPairKind;
  stage: MatchupStage;
  /** True when both sides have numeric scores and at least one recorded (non-placeholder) total. */
  completed: boolean;
  /** Counts toward manager W/L/T and H2H only when true. */
  countsAsGame: boolean;
  home: MatchupEntry | null;
  away: MatchupEntry | null;
  outcomeForHome: MatchupOutcome;
  availability: DataAvailability;
};

export type PlayoffBracketMatch = {
  leagueSeasonId: LeagueSeasonId;
  bracket: "winners" | "losers";
  round: number | null;
  match: number | null;
  /** Sleeper `p` — place being played for (1 = championship). Null when absent. */
  placement: number | null;
  team1RosterSlotId: RosterSlotId | null;
  team2RosterSlotId: RosterSlotId | null;
  winnerRosterSlotId: RosterSlotId | null;
  loserRosterSlotId: RosterSlotId | null;
  /** Prior match whose winner feeds team1 (`t1_from.w`). */
  team1FromWinnerMatch: number | null;
  /** Prior match whose loser feeds team1 (`t1_from.l`). */
  team1FromLoserMatch: number | null;
  /** Prior match whose winner feeds team2 (`t2_from.w`). */
  team2FromWinnerMatch: number | null;
  /** Prior match whose loser feeds team2 (`t2_from.l`). */
  team2FromLoserMatch: number | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type OwnershipTenure = {
  playerId: PlayerId;
  managerId: ManagerId | null;
  franchiseId: FranchiseId | null;
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  startWeek: MaybeValue<number>;
  endWeek: MaybeValue<number>;
  availability: DataAvailability;
};
