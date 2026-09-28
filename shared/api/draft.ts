/**
 * Public draft history contracts — league-scoped only.
 * No external player valuations; no trade-winner claims.
 * Hub focuses on manager draft aggregates + future pick lineage (no draft boards).
 */

import type { DiscoveryLeagueCard } from "./discovery";
import type { HistoryRequestSummary } from "./history";
import type { ManagerFirstRoundDraft } from "./managerProfile";
import type { MembershipStatusDto } from "./membership";

/** Set true when traded-pick lineage is ready to ship. */
export const FUTURE_PICK_LINEAGE_ENABLED = false;

export type DraftManagerRef = {
  managerId: string | null;
  displayName: string | null;
  username: string | null;
  rosterSlotId: number | null;
  franchiseId: string | null;
  teamName: string | null;
};

type DraftPlayerRef = {
  playerId: string | null;
  fullName: string | null;
  position: string | null;
};

export type DraftedPlayerStatDto = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  timesDrafted: number;
  seasons: string[];
};

export type ManagerDraftHistoryDto = {
  manager: DraftManagerRef;
  membershipStatus: MembershipStatusDto;
  /** Seasons this manager was a primary roster owner in the connected league history. */
  seasonsInLeague: number;
  mostFrequentlyDraftedPlayers: DraftedPlayerStatDto[];
  /** First-round picks by draft this manager was in (newest first). Empty picks = no 1st. */
  firstRoundDrafts: ManagerFirstRoundDraft[];
};

type PickLineageTransferDto = {
  from: DraftManagerRef;
  to: DraftManagerRef;
};

export type PickLineageDto = {
  season: string;
  round: number;
  originalFranchise: DraftManagerRef;
  transfers: PickLineageTransferDto[];
  finalDraftingFranchise: DraftManagerRef | null;
  selectedPlayer: DraftPlayerRef | null;
  selectedPickNo: number | null;
  draftId: string | null;
  unresolved: boolean;
  unresolvedReason: string | null;
};

export type DraftsHubResponse = {
  league: DiscoveryLeagueCard;
  managerDraftHistory: ManagerDraftHistoryDto[];
  /** Future / unused picks with traded-pick movement (includes unresolved partial chains). */
  futurePickLineage: PickLineageDto[];
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
};
