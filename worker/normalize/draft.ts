import { available, unavailable } from "../../shared/domain/availability";
import type {
  Draft,
  DraftPick,
  TradedPick,
  Transaction,
} from "../../shared/domain/player";
import type { DraftId, LeagueSeasonId, ManagerId } from "../../shared/domain/ids";
import type {
  SleeperDraft as SleeperDraftDto,
  SleeperDraftPick as SleeperDraftPickDto,
  SleeperTradedPick as SleeperTradedPickDto,
} from "../sleeper/schemas/draft";
import type { SleeperTransaction as SleeperTransactionDto } from "../sleeper/schemas/transaction";
import { optionalString } from "./helpers";

function numberRecord(
  value: Record<string, number> | null | undefined,
): Record<string, number> | null {
  if (!value || typeof value !== "object") return null;
  const out: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number" && Number.isFinite(entry)) {
      out[key] = entry;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function playerNameFromMetadata(
  metadata: Record<string, unknown> | null | undefined,
): string | null {
  if (!metadata) return null;
  const fullName =
    typeof metadata.full_name === "string" ? optionalString(metadata.full_name) : null;
  if (fullName) return fullName;
  const first =
    typeof metadata.first_name === "string" ? optionalString(metadata.first_name) : null;
  const last =
    typeof metadata.last_name === "string" ? optionalString(metadata.last_name) : null;
  const joined = [first, last].filter(Boolean).join(" ");
  return joined || null;
}

function positionFromMetadata(
  metadata: Record<string, unknown> | null | undefined,
): string | null {
  if (!metadata || typeof metadata.position !== "string") return null;
  return optionalString(metadata.position);
}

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
    draftOrder: numberRecord(dto.draft_order ?? null),
    slotToRosterId: numberRecord(dto.slot_to_roster_id ?? null),
    availability: draftId
      ? available()
      : unavailable("missing_field", "draft_id is required"),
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
    playerName: playerNameFromMetadata(dto.metadata ?? null),
    position: positionFromMetadata(dto.metadata ?? null),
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
