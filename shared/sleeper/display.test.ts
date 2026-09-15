import { describe, expect, it } from "vitest";
import {
  formatLeagueStatus,
  mapReceptionScoring,
  mapSleeperLeagueType,
  mapSuperflex,
  mapTePremium,
  sleeperAvatarUrl,
  depthChartColumns,
  depthChartRows,
  orderChartPositions,
} from "./display";

describe("sleeper display helpers", () => {
  it("builds avatar urls", () => {
    expect(sleeperAvatarUrl("abc")).toBe("https://sleepercdn.com/avatars/thumbs/abc");
    expect(sleeperAvatarUrl(null)).toBeNull();
    expect(sleeperAvatarUrl("../evil")).toBeNull();
    expect(sleeperAvatarUrl("https://evil.example/x")).toBeNull();
  });

  it("maps known league types only", () => {
    expect(mapSleeperLeagueType({ type: 2 })).toBe("Dynasty");
    expect(mapSleeperLeagueType({ type: 99 })).toBeNull();
    expect(mapSleeperLeagueType(null)).toBeNull();
  });

  it("formats known league statuses for display", () => {
    expect(formatLeagueStatus("pre_draft")).toBe("Pre-draft");
    expect(formatLeagueStatus("drafting")).toBe("Drafting");
    expect(formatLeagueStatus("in_season")).toBe("In season");
    expect(formatLeagueStatus("complete")).toBe("Complete");
  });

  it("falls back readably for unknown statuses without inventing one", () => {
    expect(formatLeagueStatus("post_season_bracket")).toBe("Post season bracket");
    expect(formatLeagueStatus(null)).toBeNull();
    expect(formatLeagueStatus("")).toBeNull();
  });

  it("maps reception scoring from scoring_settings.rec", () => {
    expect(mapReceptionScoring({ rec: 1 })).toBe("PPR");
    expect(mapReceptionScoring({ rec: 0.5 })).toBe("Half PPR");
    expect(mapReceptionScoring({ rec: 0 })).toBe("Standard");
    expect(mapReceptionScoring({ rec: 0.75 })).toBeNull();
    expect(mapReceptionScoring(null)).toBeNull();
  });

  it("detects SUPER_FLEX without inventing when positions are missing", () => {
    expect(mapSuperflex(["QB", "SUPER_FLEX", "BN"])).toBe(true);
    expect(mapSuperflex(["QB", "FLEX", "BN"])).toBe(false);
    expect(mapSuperflex(null)).toBeNull();
  });

  it("detects TE premium from bonus_rec_te", () => {
    expect(mapTePremium({ bonus_rec_te: 1.5 })).toBe(true);
    expect(mapTePremium({ bonus_rec_te: 0.75 })).toBe(true);
    expect(mapTePremium({ bonus_rec_te: 0 })).toBe(false);
    expect(mapTePremium({ rec: 1 })).toBe(false);
    expect(mapTePremium(null)).toBeNull();
  });

  it("builds depth-chart columns from league slots without inventing K or D/ST", () => {
    expect(depthChartColumns(["QB", "RB", "RB", "WR", "TE", "FLEX", "BN", "BN"])).toEqual(
      ["QB", "RB", "WR", "TE"],
    );
    expect(depthChartColumns(["QB", "RB", "WR", "TE", "K", "DEF", "BN"])).toEqual([
      "QB",
      "RB",
      "WR",
      "TE",
      "K",
      "DEF",
    ]);
    expect(depthChartColumns(null)).toBeNull();
    expect(orderChartPositions(["WR", "DST", "QB", null])).toEqual(["QB", "WR", "DEF"]);
  });

  it("orders a depth-chart row by season points, not roster insertion", () => {
    const rows = depthChartRows(
      [
        { playerId: "low", fullName: "Trey Lance", position: "WR", points: 12 },
        { playerId: "high", fullName: "Tee Higgins", position: "WR", points: 180 },
        { playerId: "mid", fullName: "Drake London", position: "WR", points: 90 },
      ],
      ["WR"],
    );
    expect(rows[0]?.players.map((player) => player.fullName)).toEqual([
      "Tee Higgins",
      "Drake London",
      "Trey Lance",
    ]);
  });
});
