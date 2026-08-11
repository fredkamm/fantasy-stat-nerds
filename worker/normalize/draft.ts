import { available, unavailable } from "../../shared/domain/availability";
import type { Draft, DraftPick, TradedPick, Transaction } from "../../shared/domain/player";
import type { DraftId, LeagueSeasonId, ManagerId } from "../../shared/domain/ids";
import type {
  SleeperDraft as SleeperDraftDto,
  SleeperDraftPick as SleeperDraftPickDto,
  SleeperTradedPick as SleeperTradedPickDto,
} from "../sleeper/schemas/draft";
import type { SleeperTransaction as SleeperTransactionDto } from "../sleeper/schemas/transaction";
import { optionalString } from "./helpers";

export function normalizeDraft(
  dto: SleeperDraftDto,
  options?: { includeRaw?: boolean },
): Draft {
  const draftId = (dto.draft_id?.trim() ?? "") as DraftId;
  return {
    draftId,
    leagueSeasonId: optionalString(dto.league_id) as LeagueSeasonId | null,
    season: optionalString(dto.season),
    status: optionalString(dto.status),
    type: optionalString(dto.type),
    sport: optionalString(dto.sport),
    startTime: dto.start_time ?? null,
    settings: dto.settings ?? null,
    availability: draftId ? available() : unavailable("missing_field", "draft_id is required"),
    ...(options?.includeRaw ? { raw: dto } : {}),
  };
}

export function normalizeDraftPicks(
  dtos: SleeperDraftPickDto[],
  options?: { includeRaw?: boolean },
): DraftPick[] {
  return dtos.map((dto) => ({
    draftId: optionalString(dto.draft_id) as DraftId | null,
    pickNo: dto.pick_no ?? null,
    round: dto.round ?? null,
    draftSlot: dto.draft_slot ?? null,
    rosterSlotId: dto.roster_id ?? null,
    managerId: optionalString(dto.picked_by) as ManagerId | null,
    playerId: optionalString(dto.player_id),
    isKeeper: dto.is_keeper ?? null,
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  }));
}

export function normalizeTradedPicks(
  dtos: SleeperTradedPickDto[],
  options?: { includeRaw?: boolean },
): TradedPick[] {
  return dtos.map((dto) => ({
    season: optionalString(dto.season),
    round: dto.round ?? null,
    rosterSlotId: dto.roster_id ?? null,
    ownerRosterSlotId: dto.owner_id ?? null,
    previousOwnerRosterSlotId: dto.previous_owner_id ?? null,
    draftId: optionalString(dto.draft_id) as DraftId | null,
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  }));
}

export function normalizeTransactions(
  dtos: SleeperTransactionDto[],
  options?: { includeRaw?: boolean },
): Transaction[] {
  return dtos.map((dto) => ({
    transactionId: optionalString(dto.transaction_id),
    type: optionalString(dto.type),
    status: optionalString(dto.status),
    created: dto.created ?? null,
    leg: dto.leg ?? null,
    creatorManagerId: optionalString(dto.creator) as ManagerId | null,
    adds: dto.adds ?? null,
    drops: dto.drops ?? null,
    rosterSlotIds: Array.isArray(dto.roster_ids)
      ? dto.roster_ids.filter((id): id is number => typeof id === "number")
      : [],
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  }));
}
