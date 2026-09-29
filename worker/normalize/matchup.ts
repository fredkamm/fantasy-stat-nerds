import {
  available,
  missingValue,
  partial,
  unavailable,
  valueOf,
} from "../../shared/domain/availability";
import type {
  MatchupEntry,
  MatchupPairKind,
  MatchupStage,
  NormalizedMatchup,
  PlayoffBracketMatch,
} from "../../shared/domain/matchup";
import type {
  FranchiseId,
  LeagueSeasonId,
  ManagerId,
  RosterSlotId,
} from "../../shared/domain/ids";
import type {
  SleeperBracketGame as SleeperBracketGameDto,
  SleeperMatchup as SleeperMatchupDto,
} from "../sleeper/schemas/matchup";
import { asStringArray } from "./helpers";
import { readSettingsNumber } from "../history/bounds";
import { sleeperPoints } from "./points";
import { bracketMatchKey, championshipPathMatchKeys } from "./bracketPath";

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
  if (
    customPoints !== null &&
    customPoints !== undefined &&
    !Number.isNaN(customPoints)
  ) {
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
                point === null || point === undefined || Number.isNaN(point)
                  ? null
                  : point,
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
  /** Current NFL week is still live — scores may exist, but the game is not final. */
  weekInProgress?: boolean;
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
    const bothNumeric = home.points.kind === "value" && away.points.kind === "value";
    const recorded = entryHasRecordedScore(home) || entryHasRecordedScore(away);
    const scoreReady = bothNumeric && recorded;
    const completed = scoreReady && context.weekInProgress !== true;

    result.push({
      leagueSeasonId: home.leagueSeasonId,
      season: home.season,
      week: home.week,
      matchupPairId: pairId,
      kind: completed ? "two_team" : "incomplete",
      stage: classifyStage(home.week, [home, away], context),
      completed,
      countsAsGame: completed,
      home,
      away,
      outcomeForHome: completed ? outcomeFor(home, away) : "unavailable",
      availability: completed
        ? available()
        : partial(
            ["missing_field"],
            context.weekInProgress && scoreReady
              ? "NFL week is still in progress"
              : recorded
                ? "One or both sides missing scores"
                : "Matchup scores are placeholders (unplayed 0-0)",
          ),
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
      availability: partial(
        ["missing_field"],
        "matchup_id missing; cannot pair opponent",
      ),
    });
  }

  return result;
}

/** True when the entry has more than Sleeper's unplayed 0-0 placeholder. */
export function entryHasRecordedScore(entry: MatchupEntry): boolean {
  if (entry.customPoints != null) return true;
  if (isNonZeroScore(entry.sourcePoints)) return true;
  if (entry.starterPoints.some(isNonZeroScore)) return true;
  if (entry.playersPoints) {
    return Object.values(entry.playersPoints).some(isNonZeroScore);
  }
  return false;
}

function isNonZeroScore(value: number | null | undefined): boolean {
  return value != null && sleeperPoints(value) !== 0;
}

function outcomeFor(
  home: MatchupEntry,
  away: MatchupEntry,
): NormalizedMatchup["outcomeForHome"] {
  if (home.points.kind !== "value" || away.points.kind !== "value") {
    return "unavailable";
  }
  const homeScore = sleeperPoints(home.points.value);
  const awayScore = sleeperPoints(away.points.value);
  if (homeScore > awayScore) return "win";
  if (homeScore < awayScore) return "loss";
  return "tie";
}

function classifyStage(
  week: number,
  sides: MatchupEntry[],
  context: PairMatchupsContext,
): MatchupStage {
  const playoffStart = readSettingsNumber(context.settings ?? null, "playoff_week_start");
  if (playoffStart == null) return "regular";
  if (week < playoffStart) return "regular";

  const rosterIds = new Set(
    sides
      .map((side) => side.rosterSlotId)
      .filter((id) => typeof id === "number" && id >= 0),
  );

  if (findBracketGameForRosters(context.losersBracket ?? [], rosterIds)) {
    return "consolation";
  }

  const winners = context.winnersBracket ?? [];
  const winnersGame = findBracketGameForRosters(winners, rosterIds);
  if (winnersGame) {
    const pathKeys = championshipPathMatchKeys(winners);
    const key = bracketMatchKey(winnersGame);
    if (key && pathKeys.has(key)) return "playoffs";
    // On winners_bracket but not on the path to p===1 (eliminated-team games,
    // 3rd/5th place, etc.).
    return "consolation";
  }

  return "unknown";
}

function findBracketGameForRosters(
  bracket: PlayoffBracketMatch[],
  rosterIds: Set<number>,
): PlayoffBracketMatch | null {
  if (rosterIds.size === 0) return null;
  for (const game of bracket) {
    const pair = [game.team1RosterSlotId, game.team2RosterSlotId].filter(
      (id): id is number => typeof id === "number",
    );
    if (pair.length === 2) {
      if (rosterIds.has(pair[0]!) && rosterIds.has(pair[1]!)) return game;
      continue;
    }
    if (game.winnerRosterSlotId != null && game.loserRosterSlotId != null) {
      if (
        rosterIds.has(game.winnerRosterSlotId) &&
        rosterIds.has(game.loserRosterSlotId)
      ) {
        return game;
      }
    }
  }
  return null;
}

function readBracketFrom(raw: unknown): {
  winnerMatch: number | null;
  loserMatch: number | null;
} {
  if (!raw || typeof raw !== "object") {
    return { winnerMatch: null, loserMatch: null };
  }
  const record = raw as Record<string, unknown>;
  const winnerMatch =
    typeof record.w === "number" && Number.isFinite(record.w) ? record.w : null;
  const loserMatch =
    typeof record.l === "number" && Number.isFinite(record.l) ? record.l : null;
  return { winnerMatch, loserMatch };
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
        team1FromWinnerMatch: null,
        team1FromLoserMatch: null,
        team2FromWinnerMatch: null,
        team2FromLoserMatch: null,
        availability: unavailable(
          "malformed_source_group",
          "Bracket payload is not an array",
        ),
      },
    ];
  }

  return dtos.map((dto) => {
    const t1From = readBracketFrom((dto as { t1_from?: unknown }).t1_from);
    const t2From = readBracketFrom((dto as { t2_from?: unknown }).t2_from);
    return {
      leagueSeasonId: context.leagueSeasonId,
      bracket: context.bracket,
      round: dto.r ?? null,
      match: dto.m ?? null,
      placement: dto.p ?? null,
      team1RosterSlotId: dto.t1 ?? null,
      team2RosterSlotId: dto.t2 ?? null,
      winnerRosterSlotId: dto.w ?? null,
      loserRosterSlotId: dto.l ?? null,
      team1FromWinnerMatch: t1From.winnerMatch,
      team1FromLoserMatch: t1From.loserMatch,
      team2FromWinnerMatch: t2From.winnerMatch,
      team2FromLoserMatch: t2From.loserMatch,
      availability: available(),
      ...(options?.includeRaw ? { raw: dto } : {}),
    };
  });
}
