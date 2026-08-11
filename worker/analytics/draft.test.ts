import { describe, expect, it } from "vitest";
import { available } from "../../shared/domain/availability";
import type { Draft, DraftPick, TradedPick } from "../../shared/domain/player";
import {
  buildManagerDraftHistory,
  buildManagerDraftPickStats,
  buildPickLineages,
} from "./draft";

function traded(
  partial: Partial<TradedPick> &
    Pick<TradedPick, "season" | "round" | "rosterSlotId" | "ownerRosterSlotId">,
): TradedPick {
  return {
    previousOwnerRosterSlotId: partial.previousOwnerRosterSlotId ?? null,
    draftId: partial.draftId ?? null,
    availability: available(),
    ...partial,
  };
}

function pick(
  partial: Partial<DraftPick> & Pick<DraftPick, "round" | "rosterSlotId" | "playerId">,
): DraftPick {
  return {
    draftId: partial.draftId ?? "d1",
    pickNo: partial.pickNo ?? 1,
    draftSlot: partial.draftSlot ?? 1,
    managerId: partial.managerId ?? "m1",
    playerName: partial.playerName ?? null,
    position: partial.position ?? null,
    isKeeper: partial.isKeeper ?? false,
    availability: available(),
    ...partial,
  };
}

function draft(
  partial: Partial<Draft> & Pick<Draft, "draftId" | "type">,
): Draft {
  return {
    leagueSeasonId: (partial.leagueSeasonId ?? "lg1") as Draft["leagueSeasonId"],
    season: partial.season ?? "2024",
    status: "complete",
    sport: "nfl",
    startTime: 1,
    settings: null,
    draftOrder: null,
    slotToRosterId: null,
    availability: available(),
    ...partial,
  };
}

describe("buildPickLineages", () => {
  it("walks a single traded pick", () => {
    const results = buildPickLineages({
      tradedPicks: [
        traded({
          season: "2026",
          round: 1,
          rosterSlotId: 1,
          previousOwnerRosterSlotId: 1,
          ownerRosterSlotId: 3,
          draftId: "d-future",
        }),
      ],
      draftPicks: [],
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.transfers).toEqual([
      { fromRosterSlotId: 1, toRosterSlotId: 3 },
    ]);
    expect(results[0]?.finalOwnerRosterSlotId).toBe(3);
    expect(results[0]?.unresolved).toBe(false);
    expect(results[0]?.selectedPlayer).toBeNull();
  });

  it("walks a pick moved multiple times", () => {
    const results = buildPickLineages({
      tradedPicks: [
        traded({
          season: "2025",
          round: 2,
          rosterSlotId: 4,
          previousOwnerRosterSlotId: 4,
          ownerRosterSlotId: 2,
          draftId: "d2",
        }),
        traded({
          season: "2025",
          round: 2,
          rosterSlotId: 4,
          previousOwnerRosterSlotId: 2,
          ownerRosterSlotId: 7,
          draftId: "d2",
        }),
      ],
      draftPicks: [],
    });

    expect(results[0]?.transfers).toEqual([
      { fromRosterSlotId: 4, toRosterSlotId: 2 },
      { fromRosterSlotId: 2, toRosterSlotId: 7 },
    ]);
    expect(results[0]?.finalOwnerRosterSlotId).toBe(7);
    expect(results[0]?.unresolved).toBe(false);
  });

  it("marks incomplete lineage unresolved and keeps partial chain", () => {
    const results = buildPickLineages({
      tradedPicks: [
        // Mid-chain edge only — missing hop from original 1
        traded({
          season: "2026",
          round: 1,
          rosterSlotId: 1,
          previousOwnerRosterSlotId: 9,
          ownerRosterSlotId: 3,
        }),
      ],
      draftPicks: [],
    });

    expect(results[0]?.transfers).toEqual([]);
    expect(results[0]?.unresolved).toBe(true);
    expect(results[0]?.finalOwnerRosterSlotId).toBeNull();
    expect(results[0]?.unresolvedReason).toMatch(/Could not prove|No continuous/i);
  });

  it("attaches selected player when pick eventually selected", () => {
    const results = buildPickLineages({
      tradedPicks: [
        traded({
          season: "2024",
          round: 1,
          rosterSlotId: 1,
          previousOwnerRosterSlotId: 1,
          ownerRosterSlotId: 5,
          draftId: "d1",
        }),
      ],
      draftPicks: [
        pick({
          draftId: "d1",
          round: 1,
          rosterSlotId: 5,
          playerId: "4046",
          playerName: "Patrick Mahomes",
          position: "QB",
          pickNo: 3,
          managerId: "m5",
        }),
      ],
      drafts: [draft({ draftId: "d1", type: "snake", season: "2024" })],
    });

    expect(results[0]?.unresolved).toBe(false);
    expect(results[0]?.selectedPlayer).toEqual({
      playerId: "4046",
      fullName: "Patrick Mahomes",
      position: "QB",
      pickNo: 3,
      draftId: "d1",
      managerId: "m5",
    });
  });

  it("does not fabricate when ambiguous next owner", () => {
    const results = buildPickLineages({
      tradedPicks: [
        traded({
          season: "2026",
          round: 1,
          rosterSlotId: 2,
          previousOwnerRosterSlotId: 2,
          ownerRosterSlotId: 3,
        }),
        traded({
          season: "2026",
          round: 1,
          rosterSlotId: 2,
          previousOwnerRosterSlotId: 2,
          ownerRosterSlotId: 8,
        }),
      ],
      draftPicks: [],
    });

    expect(results[0]?.unresolved).toBe(true);
    expect(results[0]?.transfers).toEqual([]);
    expect(results[0]?.unresolvedReason).toMatch(/Ambiguous/i);
  });
});

describe("manager and repeat draft history", () => {
  it("aggregates manager draft history and position distribution", () => {
    const drafts = [
      draft({ draftId: "d1", type: "snake", season: "2023" }),
      draft({ draftId: "d2", type: "linear", season: "2024" }),
    ];
    const picks = [
      pick({
        draftId: "d1",
        managerId: "alice",
        playerId: "p1",
        playerName: "A",
        position: "WR",
        round: 1,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2",
        managerId: "alice",
        playerId: "p1",
        playerName: "A",
        position: "WR",
        round: 2,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2",
        managerId: "alice",
        playerId: "p2",
        playerName: "B",
        position: "RB",
        round: 3,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d1",
        managerId: "bob",
        playerId: "p3",
        playerName: "C",
        position: "QB",
        round: 1,
        rosterSlotId: 2,
      }),
    ];

    const history = buildManagerDraftHistory(picks, drafts);
    const alice = history.find((h) => h.managerId === "alice");
    expect(alice?.mostFrequentlyDraftedPlayers[0]?.timesDrafted).toBe(2);
    expect(alice?.mostFrequentlyDraftedPlayers[0]?.playerId).toBe("p1");
  });

  it("supports snake, linear, and rookie draft typing via draft.type", () => {
    const drafts = [
      draft({ draftId: "snake", type: "snake", season: "2022" }),
      draft({ draftId: "linear", type: "linear", season: "2023" }),
      draft({ draftId: "rookie", type: "rookie", season: "2024" }),
    ];
    expect(drafts.map((d) => d.type)).toEqual(["snake", "linear", "rookie"]);

    const picks = drafts.map((d, i) =>
      pick({
        draftId: d.draftId,
        managerId: "m1",
        playerId: `p${i}`,
        round: 1,
        rosterSlotId: 1,
        position: "TE",
      }),
    );
    const history = buildManagerDraftHistory(picks, drafts);
    expect(history[0]?.mostFrequentlyDraftedPlayers).toHaveLength(3);
  });

  it("attributes picks to roster owner when picked_by is missing", () => {
    const drafts = [
      draft({ draftId: "startup", type: "snake", season: "2024", leagueSeasonId: "lg1" }),
      draft({ draftId: "rookie", type: "linear", season: "2024", leagueSeasonId: "lg1" }),
    ];
    const picks = [
      pick({
        draftId: "startup",
        managerId: null,
        playerId: "a",
        round: 1,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "rookie",
        managerId: null,
        playerId: "b",
        round: 1,
        rosterSlotId: 1,
      }),
    ];
    const rosterOwnerBySeason = new Map([
      ["lg1", new Map([[1, "m1"]])],
    ]);
    const history = buildManagerDraftPickStats({
      picks,
      drafts,
      rosterOwnerBySeason,
    });
    expect(history[0]?.managerId).toBe("m1");
    expect(history[0]?.mostFrequentlyDraftedPlayers).toHaveLength(2);
  });

  it("breaks most-drafted ties by most recent season", () => {
    const drafts = [
      draft({ draftId: "d2023a", type: "snake", season: "2023" }),
      draft({ draftId: "d2023b", type: "snake", season: "2023" }),
      draft({ draftId: "d2023c", type: "snake", season: "2023" }),
      draft({ draftId: "d2024a", type: "snake", season: "2024" }),
      draft({ draftId: "d2024b", type: "snake", season: "2024" }),
      draft({ draftId: "d2025", type: "snake", season: "2025" }),
    ];
    const picks = [
      // Chase drafted 3× through 2024
      pick({
        draftId: "d2023a",
        managerId: "m1",
        playerId: "chase",
        playerName: "Ja'Marr Chase",
        round: 1,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2023b",
        managerId: "m1",
        playerId: "chase",
        playerName: "Ja'Marr Chase",
        round: 1,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2024a",
        managerId: "m1",
        playerId: "chase",
        playerName: "Ja'Marr Chase",
        round: 1,
        rosterSlotId: 1,
      }),
      // Bucky also 3×, but most recent is 2025
      pick({
        draftId: "d2023c",
        managerId: "m1",
        playerId: "bucky",
        playerName: "Bucky Irving",
        round: 2,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2024b",
        managerId: "m1",
        playerId: "bucky",
        playerName: "Bucky Irving",
        round: 2,
        rosterSlotId: 1,
      }),
      pick({
        draftId: "d2025",
        managerId: "m1",
        playerId: "bucky",
        playerName: "Bucky Irving",
        round: 1,
        rosterSlotId: 1,
      }),
    ];

    const history = buildManagerDraftHistory(picks, drafts);
    expect(history[0]?.mostFrequentlyDraftedPlayers[0]?.playerId).toBe("bucky");
    expect(history[0]?.mostFrequentlyDraftedPlayers[0]?.timesDrafted).toBe(3);
    expect(history[0]?.mostFrequentlyDraftedPlayers[1]?.playerId).toBe("chase");
  });
});
