import { available } from "../../shared/domain/availability";
import type { ManagerSeasonStats } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { applyOutcome } from "./manager";
import { sidesForManager } from "./sides";
import { findChampionshipGame } from "../normalize/bracketPath";

export { findChampionshipGame } from "../normalize/bracketPath";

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
    if (side.stage === "playoffs") {
      playoffAppearance = true;
      applyOutcome(side.outcome, playoffRecord);
    } else if (side.stage === "consolation") {
      // Consolation / losers bracket never counts toward playoff record or appearance.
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
