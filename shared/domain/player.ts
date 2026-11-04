import type { DataAvailability } from "./availability";
import type { DraftId, LeagueSeasonId, ManagerId, PlayerId, RosterSlotId } from "./ids";

export type Player = {
  playerId: PlayerId;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  position: string | null;
  team: string | null;
  status: string | null;
  injuryStatus: string | null;
  active: boolean | null;
  fantasyPositions: string[];
  searchRank?: number | null;
  age?: number | null;
  yearsExp?: number | null;
  depthChartOrder?: number | null;
  depthChartPosition?: string | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type Draft = {
  draftId: DraftId;
  leagueSeasonId: LeagueSeasonId | null;
  season: string | null;
  status: string | null;
  type: string | null;
  sport: string | null;
  startTime: number | null;
  settings: Record<string, unknown> | null;
  /** Sleeper draft_order: managerId -> draft slot. */
  draftOrder: Record<string, number> | null;
  /** Sleeper slot_to_roster_id: draft slot string -> roster slot id. */
  slotToRosterId: Record<string, number> | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type DraftPick = {
  draftId: DraftId | null;
  pickNo: number | null;
  round: number | null;
  draftSlot: number | null;
  rosterSlotId: RosterSlotId | null;
  /** Manager who made the pick when Sleeper provides picked_by (user id). */
  managerId: ManagerId | null;
  playerId: PlayerId | null;
  /** Display name from pick metadata when present. */
  playerName: string | null;
  /** Position from pick metadata when present. */
  position: string | null;
  isKeeper: boolean | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type TradedPick = {
  season: string | null;
  round: number | null;
  /** Original roster slot the pick belongs to. */
  rosterSlotId: RosterSlotId | null;
  /** Current owning roster slot. */
  ownerRosterSlotId: RosterSlotId | null;
  previousOwnerRosterSlotId: RosterSlotId | null;
  draftId: DraftId | null;
  availability: DataAvailability;
  raw?: unknown;
};

export type Transaction = {
  transactionId: string | null;
  type: string | null;
  status: string | null;
  created: number | null;
  leg: number | null;
  creatorManagerId: ManagerId | null;
  adds: Record<string, number> | null;
  drops: Record<string, number> | null;
  rosterSlotIds: RosterSlotId[];
  availability: DataAvailability;
  raw?: unknown;
};
