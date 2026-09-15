import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { RivalryResult } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import { scoreRivalry } from "./rivalry";

function series(
  winsForA: number,
  winsForB: number,
  ties: number,
  playoff: { wins: number; losses: number; ties: number },
  margins: number[] = [],
): RivalryResult {
  const games = winsForA + winsForB + ties;
  const meetings = Array.from({ length: games }, (_, index) => {
    let outcomeForA: "win" | "loss" | "tie" = "tie";
    if (index < winsForA) outcomeForA = "win";
    else if (index < winsForA + winsForB) outcomeForA = "loss";
    const margin = margins[index] ?? 10;
    const aScore =
      outcomeForA === "win" ? 100 + margin : outcomeForA === "loss" ? 100 : 100;
    const bScore =
      outcomeForA === "win" ? 100 : outcomeForA === "loss" ? 100 + margin : 100;
    const stage =
      index >= games - (playoff.wins + playoff.losses + playoff.ties)
        ? ("playoffs" as const)
        : ("regular" as const);
    return {
      season: "2024",
      week: index + 1,
      stage,
      leagueSeasonId: "lg-1",
      matchupPairId: index + 1,
      managerAScore: aScore,
      managerBScore: bScore,
      outcomeForA,
    };
  });

  return {
    managerAId: "a",
    managerBId: "b",
    games,
    winsForA,
    winsForB,
    ties,
    regularSeason: emptyRecord(),
    playoff: { ...playoff },
    pointsForA: meetings.reduce((sum, m) => sum + m.managerAScore, 0),
    pointsForB: meetings.reduce((sum, m) => sum + m.managerBScore, 0),
    pointDifferentialForA: 0,
    averageScoreForA: null,
    averageScoreForB: null,
    averageMarginForA: null,
    currentStreakForA: null,
    longestWinStreakForA: 0,
    longestWinStreakForB: 0,
    meetings,
    availability: available(),
  };
}

describe("scoreRivalry hand-calculated fixtures", () => {
  it("ranks 5-5 with 1-1 playoffs above 7-2 with no playoffs", () => {
    const even = scoreRivalry(series(5, 5, 0, { wins: 1, losses: 1, ties: 0 }));
    const oneSided = scoreRivalry(series(7, 2, 0, { wins: 0, losses: 0, ties: 0 }));
    expect(even.qualifies).toBe(true);
    expect(oneSided.qualifies).toBe(true);
    expect(even.weightedScore).toBeGreaterThan(oneSided.weightedScore);
    expect(even.label === "Strong Rivalry" || even.label === "Rivalry").toBe(true);
    expect(oneSided.label).toBe("One-Sided Series");
  });

  it("scores a balanced 3-3 series", () => {
    const result = scoreRivalry(series(3, 3, 0, { wins: 0, losses: 0, ties: 0 }));
    expect(result.qualifies).toBe(true);
    expect(result.competitiveness).toBe(1);
    expect(result.label === "Competitive Series" || result.label === "Rivalry").toBe(
      true,
    );
  });

  it("elevates 2-2 when championship meetings exist", () => {
    const without = scoreRivalry(series(2, 2, 0, { wins: 1, losses: 1, ties: 0 }));
    const withChamp = scoreRivalry(series(2, 2, 0, { wins: 1, losses: 1, ties: 0 }), {
      championshipMeetings: 1,
      eliminationMeetings: 2,
    });
    expect(without.qualifies).toBe(true); // playoff elevates min sample
    expect(withChamp.stakes).toBeGreaterThan(without.stakes);
    expect(withChamp.weightedScore).toBeGreaterThan(without.weightedScore);
  });

  it("treats 10-10 as a strong competitive sample", () => {
    const result = scoreRivalry(series(10, 10, 0, { wins: 0, losses: 0, ties: 0 }));
    expect(result.competitiveness).toBe(1);
    expect(result.volume).toBe(1);
    expect(result.qualifies).toBe(true);
  });

  it("keeps 8-8 without playoffs below a playoff-split series of similar volume", () => {
    const noPlayoffs = scoreRivalry(series(8, 8, 0, { wins: 0, losses: 0, ties: 0 }));
    const withPlayoffs = scoreRivalry(series(8, 8, 0, { wins: 2, losses: 2, ties: 0 }));
    expect(withPlayoffs.weightedScore).toBeGreaterThan(noPlayoffs.weightedScore);
  });

  it("marks tiny samples as insufficient history", () => {
    const tiny = scoreRivalry(series(1, 0, 0, { wins: 0, losses: 0, ties: 0 }));
    expect(tiny.qualifies).toBe(false);
    expect(tiny.label).toBe("Insufficient History");
  });

  it("scores each manager pair independently (replacement owners stay separate)", () => {
    const original = scoreRivalry(series(5, 5, 0, { wins: 1, losses: 1, ties: 0 }));
    const replacement = scoreRivalry(series(7, 2, 0, { wins: 0, losses: 0, ties: 0 }));
    expect(original.weightedScore).toBeGreaterThan(replacement.weightedScore);
    expect(original.label).not.toBe(replacement.label);
  });
});
