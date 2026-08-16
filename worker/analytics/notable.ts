import type { NotableMatchups } from "../../shared/domain/stats";
import type { NormalizedMatchup } from "../../shared/domain/matchup";

function completedTwoTeam(matchups: NormalizedMatchup[]): NormalizedMatchup[] {
  return matchups.filter(
    (matchup) =>
      matchup.countsAsGame &&
      matchup.kind === "two_team" &&
      matchup.home?.points.kind === "value" &&
      matchup.away?.points.kind === "value",
  );
}

function scores(matchup: NormalizedMatchup): { a: number; b: number } {
  return {
    a: (matchup.home!.points as { kind: "value"; value: number }).value,
    b: (matchup.away!.points as { kind: "value"; value: number }).value,
  };
}

export function computeNotableMatchups(matchups: NormalizedMatchup[]): NotableMatchups {
  const games = completedTwoTeam(matchups);
  if (games.length === 0) {
    return {
      closestGame: null,
      largestMargin: null,
      highestWinningScore: null,
      lowestWinningScore: null,
    };
  }

  let closestGame = games[0]!;
  let largestMargin = games[0]!;
  let highestWinningScore = games[0]!;
  let lowestWinningScore = games[0]!;

  for (const game of games) {
    const { a, b } = scores(game);
    const margin = Math.abs(a - b);
    const winning = Math.max(a, b);

    const closest = scores(closestGame);
    if (margin < Math.abs(closest.a - closest.b)) closestGame = game;

    const largest = scores(largestMargin);
    if (margin > Math.abs(largest.a - largest.b)) largestMargin = game;

    const highWinning = scores(highestWinningScore);
    if (winning > Math.max(highWinning.a, highWinning.b)) highestWinningScore = game;

    const lowWinning = scores(lowestWinningScore);
    if (winning < Math.max(lowWinning.a, lowWinning.b)) lowestWinningScore = game;
  }

  return {
    closestGame,
    largestMargin,
    highestWinningScore,
    lowestWinningScore,
  };
}

export type HighestWeekScore = {
  managerId: string | null;
  score: number;
  week: number;
  matchup: NormalizedMatchup;
};

export function computeHighestWeekScore(
  matchups: NormalizedMatchup[],
): HighestWeekScore | null {
  let best: HighestWeekScore | null = null;
  for (const matchup of matchups) {
    if (!matchup.countsAsGame) continue;
    for (const side of [matchup.home, matchup.away]) {
      if (!side || side.points.kind !== "value") continue;
      if (best == null || side.points.value > best.score) {
        best = {
          managerId: side.managerId,
          score: side.points.value,
          week: matchup.week,
          matchup,
        };
      }
    }
  }
  return best;
}
