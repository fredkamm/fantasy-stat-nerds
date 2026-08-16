import { available } from "../../shared/domain/availability";
import type { ManagerSeasonStats } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { applyOutcome } from "./manager";
import { sidesForManager } from "./sides";
import {
  bracketMatchKey,
  championshipPathMatchKeys,
  findChampionshipGame,
} from "../normalize/bracketPath";

export { findChampionshipGame } from "../normalize/bracketPath";

export type PlayoffTenureSnapshot = {
  leagueSeasonId: string;
  role: "primary" | "co_owner";
  rosterSlotId: number | null;
};

export function computeManagerSeasonStats(
  matchups: NormalizedMatchup[],
  managerId: ManagerId,
  options?: {
    winnersBracket?: PlayoffBracketMatch[];
    losersBracket?: PlayoffBracketMatch[];
    rosterSlotId?: number | null;
    role?: "primary" | "co_owner";
  },
): ManagerSeasonStats {
  const sides = sidesForManager(matchups, managerId);
  const record = emptyRecord();
  const playoffRecord = emptyRecord();
  let pointsFor = 0;
  let pointsAgainst = 0;
  let playoffAppearance = false;
  const winners = options?.winnersBracket ?? [];
  const rosterIds = managerRosterIds(
    managerId,
    matchups,
    options?.role === "co_owner" ? null : options?.rosterSlotId,
  );

  for (const side of sides) {
    if (side.stage === "playoffs") {
      playoffAppearance = true;
      applyOutcome(side.outcome, playoffRecord);
    } else if (side.stage === "regular") {
      applyOutcome(side.outcome, record);
      pointsFor += side.score;
      pointsAgainst += side.opponentScore;
    }
  }

  const championship = isChampion(rosterIds, winners);
  const runnerUp = isRunnerUp(rosterIds, winners);
  if (onChampionshipPath(rosterIds, winners)) playoffAppearance = true;

  return {
    managerId,
    season: matchups[0]?.season ?? null,
    leagueSeasonId: matchups[0]?.leagueSeasonId ?? "",
    record,
    playoffRecord,
    pointsFor,
    pointsAgainst,
    playoffAppearance: playoffAppearance || championship || runnerUp,
    championship,
    runnerUp,
    finish: championship ? 1 : runnerUp ? 2 : null,
    availability: available(),
  };
}

/**
 * Seasons this manager was a primary owner, the league actually ran playoffs,
 * and they were not on the championship path. Co-owner-only years, unstarted
 * seasons (pre-draft / no games yet), and years with no playoff field do not
 * count as misses.
 */
export function countMissedPlayoffs(input: {
  managerId: ManagerId;
  seasons: Array<{ leagueSeasonId: string; status?: string | null }>;
  snapshots: PlayoffTenureSnapshot[];
  matchups: NormalizedMatchup[];
  winnersBracketBySeason: ReadonlyMap<string, PlayoffBracketMatch[]>;
}): number {
  let missed = 0;

  for (const season of input.seasons) {
    if (season.status === "pre_draft" || season.status === "drafting") continue;

    const snapshot = input.snapshots.find(
      (row) => row.leagueSeasonId === season.leagueSeasonId,
    );
    const seasonMatchups = input.matchups.filter(
      (matchup) => matchup.leagueSeasonId === season.leagueSeasonId,
    );
    const leagueHasPlayed = seasonMatchups.some((matchup) => matchup.countsAsGame);
    if (!leagueHasPlayed) continue;

    const played = seasonMatchups.some(
      (matchup) =>
        matchup.home?.managerId === input.managerId ||
        matchup.away?.managerId === input.managerId,
    );
    if (snapshot?.role === "co_owner" && !played) continue;
    if (!played && snapshot?.role !== "primary") continue;

    const winners = input.winnersBracketBySeason.get(season.leagueSeasonId) ?? [];
    if (!seasonHadPlayoffs(winners, seasonMatchups)) continue;

    const stats = computeManagerSeasonStats(seasonMatchups, input.managerId, {
      winnersBracket: winners,
      rosterSlotId: snapshot?.rosterSlotId,
      role: snapshot?.role,
    });
    if (!stats.playoffAppearance) missed += 1;
  }

  return missed;
}

export function seasonHadPlayoffs(
  winners: PlayoffBracketMatch[],
  matchups: NormalizedMatchup[],
): boolean {
  if (matchups.some((matchup) => matchup.stage === "playoffs" && matchup.countsAsGame)) {
    return true;
  }
  if (winners.length === 0) return false;
  const pathKeys = championshipPathMatchKeys(winners);
  return winners.some((game) => {
    const key = bracketMatchKey(game);
    if (!key || !pathKeys.has(key)) return false;
    return game.team1RosterSlotId != null && game.team2RosterSlotId != null;
  });
}

function onChampionshipPath(
  rosterIds: Set<number>,
  winners: PlayoffBracketMatch[],
): boolean {
  if (rosterIds.size === 0 || winners.length === 0) return false;
  const pathKeys = championshipPathMatchKeys(winners);
  for (const game of winners) {
    const key = bracketMatchKey(game);
    if (!key || !pathKeys.has(key)) continue;
    const slots = [
      game.team1RosterSlotId,
      game.team2RosterSlotId,
      game.winnerRosterSlotId,
      game.loserRosterSlotId,
    ];
    if (slots.some((id) => id != null && rosterIds.has(id))) return true;
  }
  return false;
}

function managerRosterIds(
  managerId: ManagerId,
  matchups: NormalizedMatchup[],
  extraRosterSlotId?: number | null,
): Set<number> {
  const ids = new Set<number>();
  if (extraRosterSlotId != null) ids.add(extraRosterSlotId);
  for (const matchup of matchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (side?.managerId === managerId) ids.add(side.rosterSlotId);
    }
  }
  return ids;
}

function isChampion(rosterIds: Set<number>, winners: PlayoffBracketMatch[]): boolean {
  const final = findChampionshipGame(winners);
  if (!final || final.winnerRosterSlotId == null) return false;
  return rosterIds.has(final.winnerRosterSlotId);
}

function isRunnerUp(rosterIds: Set<number>, winners: PlayoffBracketMatch[]): boolean {
  const final = findChampionshipGame(winners);
  if (!final || final.loserRosterSlotId == null) return false;
  return rosterIds.has(final.loserRosterSlotId);
}
