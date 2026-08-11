import { available, missingValue, partial, unavailable, valueOf } from "../../shared/domain/availability";
import type {
  MatchupEntry,
  MatchupPairKind,
  MatchupStage,
  NormalizedMatchup,
  PlayoffBracketMatch,
} from "../../shared/domain/matchup";
import type { FranchiseId, LeagueSeasonId, ManagerId, RosterSlotId } from "../../shared/domain/ids";
import type {
  SleeperBracketGame as SleeperBracketGameDto,
  SleeperMatchup as SleeperMatchupDto,
} from "../sleeper/schemas/matchup";
import { asStringArray } from "./helpers";
import { readSettingsNumber } from "../history/bounds";

export type RosterOwnerLookup = ReadonlyMap<RosterSlotId, ManagerId | null>;
export type RosterFranchiseLookup = ReadonlyMap<RosterSlotId, FranchiseId | null>;

/**
 * Effective score: prefer explicit custom_points (including 0) over points.
 * Never treat a present 0 as missing.
 */
export function effectiveMatchupScore(
  points: number | null | undefined,
  customPoints: number | null | undefined,
) {
  if (customPoints !== null && customPoints !== undefined && !Number.isNaN(customPoints)) {
    return valueOf(customPoints);
  }
  if (points !== null && points !== undefined && !Number.isNaN(points)) {
    return valueOf(points);
  }
  return missingValue<number>("missing_field", "Matchup points missing");
}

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

    const sourcePoints =
      dto.points !== null && dto.points !== undefined && !Number.isNaN(dto.points)
        ? dto.points
        : null;
    const customPoints =
      dto.custom_points !== null &&
      dto.custom_points !== undefined &&
      !Number.isNaN(dto.custom_points)
        ? dto.custom_points
        : null;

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
        : effectiveMatchupScore(dto.points, dto.custom_points),
      sourcePoints,
      customPoints,
      starterIds: asStringArray(dto.starters),
      playerIds: asStringArray(dto.players),
      starterPoints: Array.isArray(dto.starters_points)
        ? dto.starters_points.map((point) =>
            point === null || point === undefined || Number.isNaN(point) ? null : point,
          )
        : [],
      playersPoints:
        dto.players_points && typeof dto.players_points === "object"
          ? Object.fromEntries(
              Object.entries(dto.players_points).map(([playerId, point]) => [
                playerId,
                point === null || point === undefined || Number.isNaN(point) ? null : point,
              ]),
            )
          : null,
      availability: malformed
        ? unavailable("malformed_source_group", "matchup roster_id invalid")
        : available(),
      ...(options?.includeRaw ? { raw: dto } : {}),
    };
  });
}

export type PairMatchupsContext = {
  settings?: Record<string, unknown> | null;
  winnersBracket?: PlayoffBracketMatch[];
  losersBracket?: PlayoffBracketMatch[];
};

export function pairNormalizedMatchups(
  entries: MatchupEntry[],
  context: PairMatchupsContext = {},
): NormalizedMatchup[] {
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
    const week = group[0]?.week ?? 0;
    const season = group[0]?.season ?? null;
    const leagueSeasonId = group[0]?.leagueSeasonId ?? "";

    if (group.length === 1) {
      const only = group[0]!;
      result.push({
        leagueSeasonId,
        season,
        week,
        matchupPairId: pairId,
        kind: "bye",
        stage: classifyStage(week, [only], context),
        completed: false,
        countsAsGame: false,
        home: only,
        away: null,
        outcomeForHome: "unavailable",
        availability: available(),
      });
      continue;
    }

    if (group.length !== 2) {
      result.push({
        leagueSeasonId,
        season,
        week,
        matchupPairId: pairId,
        kind: "malformed",
        stage: classifyStage(week, group, context),
        completed: false,
        countsAsGame: false,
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

    const [home, away] = group as [MatchupEntry, MatchupEntry];
    const bothScored = home.points.kind === "value" && away.points.kind === "value";
    const kind: MatchupPairKind = bothScored ? "two_team" : "incomplete";
    const completed = bothScored;
    const countsAsGame = completed;

    result.push({
      leagueSeasonId: home.leagueSeasonId,
      season: home.season,
      week: home.week,
      matchupPairId: pairId,
      kind,
      stage: classifyStage(home.week, [home, away], context),
      completed,
      countsAsGame,
      home,
      away,
      outcomeForHome: bothScored ? outcomeFor(home, away) : "unavailable",
      availability: bothScored
        ? available()
        : partial(["missing_field"], "One or both sides missing scores"),
    });
  }

  for (const entry of unpaired) {
    const kind: MatchupPairKind =
      entry.availability.status === "unavailable" ? "malformed" : "unknown";
    result.push({
      leagueSeasonId: entry.leagueSeasonId,
      season: entry.season,
      week: entry.week,
      matchupPairId: null,
      kind,
      stage: classifyStage(entry.week, [entry], context),
      completed: false,
      countsAsGame: false,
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
  // Full precision — no rounding before compare.
  if (home.points.value > away.points.value) return "win";
  if (home.points.value < away.points.value) return "loss";
  return "tie";
}

export function classifyStage(
  week: number,
  sides: MatchupEntry[],
  context: PairMatchupsContext,
): MatchupStage {
  const playoffStart = readSettingsNumber(context.settings ?? null, "playoff_week_start");
  if (playoffStart == null) return "unknown";
  if (week < playoffStart) return "regular";

  const rosterIds = new Set(
    sides.map((side) => side.rosterSlotId).filter((id) => typeof id === "number" && id >= 0),
  );

  const inLosers = (context.losersBracket ?? []).some((game) =>
    rosterParticipates(game, rosterIds),
  );
  if (inLosers) return "consolation";

  const inWinners = (context.winnersBracket ?? []).some((game) =>
    rosterParticipates(game, rosterIds),
  );
  if (inWinners) return "playoffs";

  // Past playoff start without bracket confirmation — treat as playoffs.
  return "playoffs";
}

function rosterParticipates(game: PlayoffBracketMatch, rosterIds: Set<number>): boolean {
  const ids = [
    game.team1RosterSlotId,
    game.team2RosterSlotId,
    game.winnerRosterSlotId,
    game.loserRosterSlotId,
  ];
  return ids.some((id) => id != null && rosterIds.has(id));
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
        placement: null,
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
    placement: dto.p ?? null,
    team1RosterSlotId: dto.t1 ?? null,
    team2RosterSlotId: dto.t2 ?? null,
    winnerRosterSlotId: dto.w ?? null,
    loserRosterSlotId: dto.l ?? null,
    availability: available(),
    ...(options?.includeRaw ? { raw: dto } : {}),
  }));
}

export function unavailableMatchupPoints(message?: string) {
  return missingValue<number>("unavailable_source", message);
}
