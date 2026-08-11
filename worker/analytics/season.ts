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

function isChampion(
  managerId: ManagerId,
  winners: PlayoffBracketMatch[],
  matchups: NormalizedMatchup[],
): boolean {
  if (winners.length === 0) return false;
  const rosters = managerRosterIds(managerId, matchups);
  const maxRound = Math.max(...winners.map((game) => game.round ?? -1));
  return winners.some(
    (game) =>
      (game.round ?? -1) === maxRound &&
      game.winnerRosterSlotId != null &&
      rosters.has(game.winnerRosterSlotId),
  );
}

function isRunnerUp(
  managerId: ManagerId,
  winners: PlayoffBracketMatch[],
  matchups: NormalizedMatchup[],
): boolean {
  if (winners.length === 0) return false;
  const rosters = managerRosterIds(managerId, matchups);
  const maxRound = Math.max(...winners.map((game) => game.round ?? -1));
  return winners.some(
    (game) =>
      (game.round ?? -1) === maxRound &&
      game.loserRosterSlotId != null &&
      rosters.has(game.loserRosterSlotId),
  );
}
