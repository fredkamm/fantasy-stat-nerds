import { describe, expect, it } from "vitest";
import { bracketFixture } from "./bracketFixtures";
import { findChampionshipGame } from "./bracketPath";

describe("findChampionshipGame", () => {
  it("uses p===1 as the championship game, not 3rd-place winners", () => {
    const winners = [
      bracketFixture({
        round: 2,
        match: 3,
        placement: 1,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 3,
      }),
      bracketFixture({
        round: 2,
        match: 4,
        placement: 3,
        winnerRosterSlotId: 2,
        loserRosterSlotId: 4,
      }),
    ];
    expect(findChampionshipGame(winners)?.match).toBe(3);
  });

  it("does not invent a champion when final round has multiple games without p", () => {
    const winners = [
      bracketFixture({ round: 3, match: 6, winnerRosterSlotId: 1, loserRosterSlotId: 2 }),
      bracketFixture({ round: 3, match: 7, winnerRosterSlotId: 3, loserRosterSlotId: 4 }),
    ];
    expect(findChampionshipGame(winners)).toBeNull();
  });

  it("falls back to the sole max-round game when p is absent", () => {
    const winners = [
      bracketFixture({ round: 1, match: 1, winnerRosterSlotId: 1, loserRosterSlotId: 2 }),
      bracketFixture({ round: 2, match: 2, winnerRosterSlotId: 1, loserRosterSlotId: 2 }),
    ];
    expect(findChampionshipGame(winners)?.match).toBe(2);
  });
});
