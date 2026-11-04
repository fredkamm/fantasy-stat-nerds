import { available, unavailable } from "../../shared/domain/availability";
import type { Player } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import type {
  SleeperPlayer as SleeperPlayerDto,
  SleeperPlayersMap as SleeperPlayersMapDto,
} from "../sleeper/schemas/player";
import { asStringArray, optionalString } from "./helpers";

function finiteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function positiveRank(value: unknown): number | null {
  const parsed = finiteNumber(value);
  if (parsed == null || parsed <= 0) return null;
  return parsed;
}

function normalizePlayer(
  dto: SleeperPlayerDto,
  fallbackId?: string,
  options?: { includeRaw?: boolean },
): Player {
  const playerId = (optionalString(dto.player_id) ??
    optionalString(fallbackId) ??
    "") as PlayerId;
  return {
    playerId,
    firstName: optionalString(dto.first_name),
    lastName: optionalString(dto.last_name),
    fullName: optionalString(dto.full_name),
    position: optionalString(dto.position),
    team: optionalString(dto.team),
    status: optionalString(dto.status),
    injuryStatus: optionalString(dto.injury_status),
    active: dto.active ?? null,
    fantasyPositions: asStringArray(dto.fantasy_positions),
    searchRank: positiveRank(dto.search_rank),
    age: finiteNumber((dto as Record<string, unknown>).age),
    yearsExp: finiteNumber((dto as Record<string, unknown>).years_exp),
    depthChartOrder: finiteNumber(dto.depth_chart_order),
    depthChartPosition: optionalString(
      typeof dto.depth_chart_position === "string" ? dto.depth_chart_position : null,
    ),
    availability: playerId
      ? available()
      : unavailable("missing_field", "player_id is required"),
    ...(options?.includeRaw ? { raw: dto } : {}),
  };
}

export function normalizePlayerCatalog(
  map: SleeperPlayersMapDto,
  options?: { includeRaw?: boolean },
): Player[] {
  return Object.entries(map).map(([key, dto]) => normalizePlayer(dto, key, options));
}
