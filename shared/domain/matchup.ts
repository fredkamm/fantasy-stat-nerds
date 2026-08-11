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
  points: MaybeValue<number>;
  starterIds: string[];
  playerIds: string[];
  availability: DataAvailability;
  raw?: unknown;
};

export type MatchupOutcome = "win" | "loss" | "tie" | "unavailable";

export type NormalizedMatchup = {
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  week: number;
  matchupPairId: number | null;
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
  team1RosterSlotId: RosterSlotId | null;
  team2RosterSlotId: RosterSlotId | null;
  winnerRosterSlotId: RosterSlotId | null;
  loserRosterSlotId: RosterSlotId | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type OwnershipTenure = {
  playerId: PlayerId;
  managerId: ManagerId | null;
  franchiseId: FranchiseId | null;
  leagueSeasonId: LeagueSeasonId;
  season: string | null;
  /** Inclusive week bounds when known; otherwise unavailable. */
  startWeek: MaybeValue<number>;
  endWeek: MaybeValue<number>;
  availability: DataAvailability;
};
