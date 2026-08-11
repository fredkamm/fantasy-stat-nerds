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
      highestCombinedScore: null,
      highestLosingScore: null,
      lowestWinningScore: null,
    };
  }

  let closestGame = games[0]!;
  let largestMargin = games[0]!;
  let highestCombinedScore = games[0]!;
  let highestLosingScore = games[0]!;
  let lowestWinningScore = games[0]!;

  for (const game of games) {
    const { a, b } = scores(game);
    const margin = Math.abs(a - b);
    const combined = a + b;
    const losing = Math.min(a, b);
    const winning = Math.max(a, b);

    const closest = scores(closestGame);
    if (margin < Math.abs(closest.a - closest.b)) closestGame = game;

    const largest = scores(largestMargin);
    if (margin > Math.abs(largest.a - largest.b)) largestMargin = game;

    const highCombined = scores(highestCombinedScore);
    if (combined > highCombined.a + highCombined.b) highestCombinedScore = game;

    const highLosing = scores(highestLosingScore);
    if (losing > Math.min(highLosing.a, highLosing.b)) highestLosingScore = game;

    const lowWinning = scores(lowestWinningScore);
    if (winning < Math.max(lowWinning.a, lowWinning.b)) lowestWinningScore = game;
  }

  return {
    closestGame,
    largestMargin,
    highestCombinedScore,
    highestLosingScore,
    lowestWinningScore,
  };
}
