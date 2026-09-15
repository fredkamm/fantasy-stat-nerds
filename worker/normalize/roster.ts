import { available, partial, unavailable } from "../../shared/domain/availability";
import type { SeasonRoster } from "../../shared/domain/league";
import type { LeagueSeasonId, ManagerId } from "../../shared/domain/ids";
import type { SleeperRoster as SleeperRosterDto } from "../sleeper/schemas/league";
import { asStringArray, optionalString } from "./helpers";

export function normalizeRosters(
  dtos: SleeperRosterDto[],
  context: { leagueSeasonId: LeagueSeasonId; season?: string | null },
  options?: { includeRaw?: boolean },
): SeasonRoster[] {
  return dtos.map((dto) => normalizeRoster(dto, context, options));
}

export function normalizeRoster(
  dto: SleeperRosterDto,
  context: { leagueSeasonId: LeagueSeasonId; season?: string | null },
  options?: { includeRaw?: boolean },
): SeasonRoster {
  const rosterSlotId = dto.roster_id;
  const managerId = optionalString(dto.owner_id) as ManagerId | null;
  const coOwnerIds = asStringArray(dto.co_owners);

  let availability = available();
  if (typeof rosterSlotId !== "number" || Number.isNaN(rosterSlotId)) {
    availability = unavailable("malformed_source_group", "roster_id must be a number");
  } else if (!managerId && coOwnerIds.length === 0) {
    availability = partial(
      ["missing_field"],
      "Roster has no owner_id (vacant or orphaned)",
    );
  }

  return {
    leagueSeasonId: context.leagueSeasonId,
    season: context.season ?? null,
    rosterSlotId: typeof rosterSlotId === "number" ? rosterSlotId : -1,
    managerId,
    coOwnerIds,
    playerIds: asStringArray(dto.players),
    starterIds: asStringArray(dto.starters),
    reserveIds: asStringArray(dto.reserve),
    taxiIds: asStringArray(dto.taxi),
    settings: dto.settings ?? null,
    availability,
    ...(options?.includeRaw ? { raw: dto } : {}),
  };
}
