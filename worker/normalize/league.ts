import { available, partial, unavailable } from "../../shared/domain/availability";
import type {
  LeagueHistory,
  LeagueSeason,
  LeagueSummary,
  SeasonMember,
} from "../../shared/domain/league";
import type { LeagueHistoryId, LeagueSeasonId } from "../../shared/domain/ids";
import type {
  SleeperLeague as SleeperLeagueDto,
  SleeperLeagueUser as SleeperLeagueUserDto,
} from "../sleeper/schemas/league";
import { optionalString } from "./helpers";

export function normalizeLeague(
  dto: SleeperLeagueDto,
  options?: { includeRaw?: boolean },
): LeagueSeason {
  const leagueSeasonId = (dto.league_id?.trim() ?? "") as LeagueSeasonId;
  const base: LeagueSummary = {
    leagueSeasonId,
    name: optionalString(dto.name),
    season: optionalString(dto.season),
    status: optionalString(dto.status),
    sport: optionalString(dto.sport),
    seasonType: optionalString(dto.season_type),
    totalRosters: dto.total_rosters ?? null,
    previousLeagueSeasonId: optionalString(dto.previous_league_id),
    draftId: optionalString(dto.draft_id),
    avatar: optionalString(dto.avatar),
    availability: leagueSeasonId
      ? available()
      : unavailable("missing_field", "league_id is required"),
    ...(options?.includeRaw ? { raw: dto } : {}),
  };

  return {
    ...base,
    settings: dto.settings ?? null,
    scoringSettings: dto.scoring_settings ?? null,
    rosterPositions: dto.roster_positions ?? null,
  };
}

export function normalizeLeagueUsers(
  dtos: SleeperLeagueUserDto[],
  context: { leagueSeasonId: LeagueSeasonId; season?: string | null },
  options?: { includeRaw?: boolean },
): SeasonMember[] {
  return dtos.map((dto) => {
    const managerId = dto.user_id?.trim() ?? "";
    const meta = dto.metadata ?? {};
    const username =
      typeof (dto as { username?: unknown }).username === "string"
        ? optionalString((dto as { username?: string | null }).username)
        : null;
    return {
      leagueSeasonId: context.leagueSeasonId,
      season: context.season ?? null,
      managerId,
      username,
      displayName: optionalString(dto.display_name),
      teamName: optionalString(
        typeof meta.team_name === "string" ? meta.team_name : null,
      ),
      avatar: optionalString(dto.avatar),
      isCommissioner: dto.is_owner === true,
      isBot: dto.is_bot === true,
      availability: managerId
        ? available()
        : unavailable("missing_field", "league user missing user_id"),
      ...(options?.includeRaw ? { raw: dto } : {}),
    };
  });
}

/**
 * Build a continuing league history from seasons already ordered newest→oldest
 * or unsorted. Links via previous_league_id; breaks yield partial availability.
 */
export function buildLeagueHistory(
  seasons: LeagueSeason[],
  options?: { leagueHistoryId?: LeagueHistoryId },
): LeagueHistory {
  if (seasons.length === 0) {
    return {
      leagueHistoryId: options?.leagueHistoryId ?? "history:empty",
      seasons: [],
      availability: unavailable("unavailable_source", "No seasons provided"),
    };
  }

  const byId = new Map(seasons.map((season) => [season.leagueSeasonId, season]));
  const tip =
    seasons.find((season) => {
      const referenced = [...byId.values()].some(
        (other) => other.previousLeagueSeasonId === season.leagueSeasonId,
      );
      return !referenced;
    }) ?? seasons[0];

  const ordered: LeagueSeason[] = [];
  const visited = new Set<string>();
  let cursor: LeagueSeason | undefined = tip;
  let chainBroken = false;

  while (cursor) {
    if (visited.has(cursor.leagueSeasonId)) break;
    visited.add(cursor.leagueSeasonId);
    ordered.push(cursor);
    const prevId = cursor.previousLeagueSeasonId;
    if (!prevId) break;
    const next = byId.get(prevId);
    if (!next) {
      chainBroken = true;
      break;
    }
    cursor = next;
  }

  const orphanCount = seasons.length - ordered.length;
  const historyId =
    options?.leagueHistoryId ?? (`history:${tip.leagueSeasonId}` as LeagueHistoryId);

  if (chainBroken || orphanCount > 0) {
    return {
      leagueHistoryId: historyId,
      seasons: ordered,
      availability: partial(
        ["partial_historical_chain"],
        chainBroken
          ? "previous_league_id points outside provided season set"
          : `${orphanCount} season(s) not reachable from tip`,
      ),
    };
  }

  return {
    leagueHistoryId: historyId,
    seasons: ordered,
    availability: available(),
  };
}
