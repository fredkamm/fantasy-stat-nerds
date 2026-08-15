import { available } from "../../shared/domain/availability";
import type { ManagerCareerStats, RecordLine } from "../../shared/domain/stats";
import { emptyRecord, winningPercentage } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { sidesForManager } from "./sides";

/**
 * Person-scoped career stats from countable games only.
 * Replacement owners never receive another person's games (keyed by managerId).
 */
export function computeManagerCareerStats(
  matchups: NormalizedMatchup[],
  managerId: ManagerId,
): ManagerCareerStats {
  const sides = sidesForManager(matchups, managerId);
  const regularSeason = emptyRecord();
  const playoff = emptyRecord();
  const consolation = emptyRecord();
  let pointsFor = 0;
  let pointsAgainst = 0;
  let regularSeasonPointsFor = 0;
  let regularSeasonPointsAgainst = 0;

  for (const side of sides) {
    applyOutcome(side.outcome, bucketFor(side.stage, regularSeason, playoff, consolation));
    pointsFor += side.score;
    pointsAgainst += side.opponentScore;
    if (side.stage !== "playoffs" && side.stage !== "consolation") {
      regularSeasonPointsFor += side.score;
      regularSeasonPointsAgainst += side.opponentScore;
    }
  }

  const wins = regularSeason.wins + playoff.wins + consolation.wins;
  const losses = regularSeason.losses + playoff.losses + consolation.losses;
  const ties = regularSeason.ties + playoff.ties + consolation.ties;
  const games = wins + losses + ties;
  const h2hGames = regularSeason.wins + regularSeason.losses + regularSeason.ties;
  const margins = sides.map((side) => side.score - side.opponentScore);

  return {
    managerId,
    games,
    wins,
    losses,
    ties,
    winningPercentage: winningPercentage({ wins, losses, ties }),
    regularSeason,
    playoff,
    consolation,
    pointsFor,
    pointsAgainst,
    regularSeasonPointsFor,
    regularSeasonPointsAgainst,
    pointsPerGame: h2hGames > 0 ? regularSeasonPointsFor / h2hGames : null,
    averageMargin: margins.length > 0 ? sum(margins) / margins.length : null,
    availability: available(),
  };
}

function bucketFor(
  stage: NormalizedMatchup["stage"],
  regular: RecordLine,
  playoff: RecordLine,
  consolation: RecordLine,
): RecordLine {
  if (stage === "playoffs") return playoff;
  if (stage === "consolation") return consolation;
  return regular;
}

export function applyOutcome(
  outcome: "win" | "loss" | "tie",
  record: RecordLine,
): void {
  if (outcome === "win") record.wins += 1;
  else if (outcome === "loss") record.losses += 1;
  else record.ties += 1;
}

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}
