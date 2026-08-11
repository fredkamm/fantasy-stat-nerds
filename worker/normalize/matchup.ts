import { available, missingValue, numberOrUnavailable, partial, unavailable } from "../../shared/domain/availability";
import type {
  MatchupEntry,
  NormalizedMatchup,
  PlayoffBracketMatch,
} from "../../shared/domain/matchup";
import type { FranchiseId, LeagueSeasonId, ManagerId, RosterSlotId } from "../../shared/domain/ids";
import type {
  SleeperBracketGame as SleeperBracketGameDto,
  SleeperMatchup as SleeperMatchupDto,
} from "../sleeper/schemas/matchup";
import { asStringArray } from "./helpers";

export type RosterOwnerLookup = ReadonlyMap<RosterSlotId, ManagerId | null>;
export type RosterFranchiseLookup = ReadonlyMap<RosterSlotId, FranchiseId | null>;

export function normalizeMatchupEntries(
  dtos: SleeperMatchupDto[],
  context: {
    leagueSeasonId: LeagueSeasonId;
    season?: string | null;
    week: number;
    ownersByRoster?: RosterOwnerLookup;
    franchisesByRoster?: RosterFranchiseLookup;
  },
  options?: { includeRaw?: boolean },
): MatchupEntry[] {
  if (!Array.isArray(dtos)) {
    return [];
  }

  return dtos.map((dto) => {
    const rosterSlotId = dto.roster_id;
    const malformed = typeof rosterSlotId !== "number" || Number.isNaN(rosterSlotId);
    const managerId = malformed
      ? null
      : (context.ownersByRoster?.get(rosterSlotId) ?? null);
    const franchiseId = malformed
      ? null
      : (context.franchisesByRoster?.get(rosterSlotId) ?? null);

    return {
      leagueSeasonId: context.leagueSeasonId,
      season: context.season ?? null,
      week: context.week,
      rosterSlotId: malformed ? -1 : rosterSlotId,
      matchupPairId: dto.matchup_id ?? null,
      managerId,
      franchiseId,
      points: malformed
        ? missingValue<number>("malformed_source_group", "matchup roster_id invalid")
        : numberOrUnavailable(dto.points ?? dto.custom_points ?? null, "Matchup points missing"),
      starterIds: asStringArray(dto.starters),
      playerIds: asStringArray(dto.players),
      availability: malformed
        ? unavailable("malformed_source_group", "matchup roster_id invalid")
        : available(),
      ...(options?.includeRaw ? { raw: dto } : {}),
    };
  });
}

export function pairNormalizedMatchups(entries: MatchupEntry[]): NormalizedMatchup[] {
  const byPair = new Map<number, MatchupEntry[]>();
  const unpaired: MatchupEntry[] = [];

  for (const entry of entries) {
    if (entry.matchupPairId === null) {
      unpaired.push(entry);
      continue;
    }
    const list = byPair.get(entry.matchupPairId) ?? [];
    list.push(entry);
    byPair.set(entry.matchupPairId, list);
  }

  const result: NormalizedMatchup[] = [];

  for (const [pairId, group] of byPair) {
    if (group.length !== 2) {
      result.push({
        leagueSeasonId: group[0]?.leagueSeasonId ?? "",
        season: group[0]?.season ?? null,
        week: group[0]?.week ?? 0,
        matchupPairId: pairId,
        home: group[0] ?? null,
        away: group[1] ?? null,
        outcomeForHome: "unavailable",
        availability: partial(
          ["malformed_source_group"],
          `Expected 2 entries for matchup_id ${pairId}, got ${group.length}`,
        ),
      });
      continue;
    }

    const [home, away] = group;
    result.push({
      leagueSeasonId: home.leagueSeasonId,
      season: home.season,
      week: home.week,
      matchupPairId: pairId,
      home,
      away,
      outcomeForHome: outcomeFor(home, away),
      availability: available(),
    });
  }

  for (const entry of unpaired) {
    result.push({
      leagueSeasonId: entry.leagueSeasonId,
      season: entry.season,
      week: entry.week,
      matchupPairId: null,
      home: entry,
      away: null,
      outcomeForHome: "unavailable",
      availability: partial(["missing_field"], "matchup_id missing; cannot pair opponent"),
    });
  }

  return result;
}

function outcomeFor(home: MatchupEntry, away: MatchupEntry): NormalizedMatchup["outcomeForHome"] {
  if (home.points.kind !== "value" || away.points.kind !== "value") {
    return "unavailable";
  }
  if (home.points.value > away.points.value) return "win";
  if (home.points.value < away.points.value) return "loss";
  return "tie";
}

export function normalizeBracketGames(
  dtos: SleeperBracketGameDto[],
  context: { leagueSeasonId: LeagueSeasonId; bracket: "winners" | "losers" },
  options?: { includeRaw?: boolean },
): PlayoffBracketMatch[] {
  if (!Array.isArray(dtos)) {
    return [
      {
        leagueSeasonId: context.leagueSeasonId,
        bracket: context.bracket,
        round: null,
        match: null,
        team1RosterSlotId: null,
        team2RosterSlotId: null,
        winnerRosterSlotId: null,
        loserRosterSlotId: null,
        availability: unavailable("malformed_source_group", "Bracket payload is not an array"),
      },
    ];
  }

  return dtos.map((dto) => ({
    leagueSeasonId: context.leagueSeasonId,
    bracket: context.bracket,
    round: dto.r ?? null,
    match: dto.m ?? null,
    team1RosterSlotId: dto.t1 ?? null,
    team2RosterSlotId: dto.t2 ?? null,
    winnerRosterSlotId: dto.w ?? null,
    loserRosterSlotId: dto.l ?? null,
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  }));
}

/** Explicit empty points — never invent 0 for analytics. */
export function unavailableMatchupPoints(message?: string) {
  return missingValue<number>("unavailable_source", message);
}
