import { available } from "../../shared/domain/availability";
import type { ManagerSeasonStats } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { applyOutcome } from "./manager";
import { sidesForManager } from "./sides";

export function computeManagerSeasonStats(
  matchups: NormalizedMatchup[],
  managerId: ManagerId,
  options?: {
    winnersBracket?: PlayoffBracketMatch[];
    losersBracket?: PlayoffBracketMatch[];
  },
): ManagerSeasonStats {
  const sides = sidesForManager(matchups, managerId);
  const record = emptyRecord();
  const playoffRecord = emptyRecord();
  let pointsFor = 0;
  let pointsAgainst = 0;
  let playoffAppearance = false;

  for (const side of sides) {
    pointsFor += side.score;
    pointsAgainst += side.opponentScore;
    if (side.stage === "playoffs" || side.stage === "consolation") {
      playoffAppearance = true;
      applyOutcome(side.outcome, playoffRecord);
    } else {
      applyOutcome(side.outcome, record);
    }
  }

  const championship = isChampion(managerId, options?.winnersBracket ?? [], matchups);
  const runnerUp = isRunnerUp(managerId, options?.winnersBracket ?? [], matchups);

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

function managerRosterIds(
  managerId: ManagerId,
  matchups: NormalizedMatchup[],
): Set<number> {
  const ids = new Set<number>();
  for (const matchup of matchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (side?.managerId === managerId) ids.add(side.rosterSlotId);
    }
  }
  return ids;
}

/**
 * True championship game only.
 * Prefer Sleeper `p === 1`. Never treat 3rd/5th-place (or toilet-bowl) games as titles.
 */
export function findChampionshipGame(
  winners: PlayoffBracketMatch[],
): PlayoffBracketMatch | null {
  if (winners.length === 0) return null;

  const byPlacement = winners.filter((game) => game.placement === 1);
  if (byPlacement.length === 1) return byPlacement[0]!;
  if (byPlacement.length > 1) {
    // Ambiguous placement tags — prefer a completed game if unique.
    const completed = byPlacement.filter((game) => game.winnerRosterSlotId != null);
    if (completed.length === 1) return completed[0]!;
    return null;
  }

  // No `p` field: only safe when the final round has exactly one game.
  const rounds = winners
    .map((game) => game.round)
    .filter((round): round is number => typeof round === "number");
  if (rounds.length === 0) return null;
  const maxRound = Math.max(...rounds);
  const finalRound = winners.filter((game) => game.round === maxRound);
  if (finalRound.length === 1) return finalRound[0]!;

  // Multiple max-round games without placement → do not invent a champion
  // (typically 1st + 3rd place games).
  return null;
}

function isChampion(
  managerId: ManagerId,
  winners: PlayoffBracketMatch[],
  matchups: NormalizedMatchup[],
): boolean {
  const final = findChampionshipGame(winners);
  if (!final || final.winnerRosterSlotId == null) return false;
  return managerRosterIds(managerId, matchups).has(final.winnerRosterSlotId);
}

function isRunnerUp(
  managerId: ManagerId,
  winners: PlayoffBracketMatch[],
  matchups: NormalizedMatchup[],
): boolean {
  const final = findChampionshipGame(winners);
  if (!final || final.loserRosterSlotId == null) return false;
  return managerRosterIds(managerId, matchups).has(final.loserRosterSlotId);
}
