import { describe, expect, it } from "vitest";
import {
  compareAdverseFor,
  computePlayoffImplications,
  detectPlayoffImplicationsSupport,
  enumerateRemainingOutcomes,
  statusFromIndependentBounds,
  type ImplicationTeamInput,
} from "./playoffImplications";

function team(
  id: number,
  wins: number,
  losses: number,
  ties = 0,
  pf = 1000 - id * 10,
  pa = 900,
): ImplicationTeamInput {
  return {
    rosterSlotId: id,
    wins,
    losses,
    ties,
    pointsFor: pf,
    pointsAgainst: pa,
  };
}

describe("detectPlayoffImplicationsSupport", () => {
  it("supports plain single-table leagues with playoff settings", () => {
    const result = detectPlayoffImplicationsSupport({
      playoff_teams: 6,
      playoff_week_start: 15,
    });
    expect(result.supported).toBe(true);
    expect(result.tiebreakMode).toBe("points_for_then_against");
  });

  it("rejects divisions", () => {
    const result = detectPlayoffImplicationsSupport({
      playoff_teams: 6,
      playoff_week_start: 15,
      divisions: 2,
    });
    expect(result.supported).toBe(false);
    expect(result.reason).toMatch(/Division/i);
  });

  it("rejects league average match", () => {
    const result = detectPlayoffImplicationsSupport({
      playoff_teams: 4,
      playoff_week_start: 14,
      league_average_match: 1,
    });
    expect(result.supported).toBe(false);
    expect(result.reason).toMatch(/average/i);
  });

  it("rejects missing playoff size", () => {
    const result = detectPlayoffImplicationsSupport({
      playoff_week_start: 15,
    });
    expect(result.supported).toBe(false);
  });
});

describe("already clinched", () => {
  it("marks a runaway leader clinched with one game left", () => {
    // 4 teams, 2 playoff spots. Team 1 at 10-0; others at most 8 wins even if they win out.
    const teams = [
      team(1, 10, 0),
      team(2, 7, 3),
      team(3, 6, 4),
      team(4, 5, 5),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: [{ week: 11, homeRosterSlotId: 3, awayRosterSlotId: 4 }],
      focusWeek: 11,
    });
    const t1 = result.teams.find((t) => t.rosterSlotId === 1)!;
    expect(t1.status).toBe("clinched");
    expect(t1.gamesRemaining).toBe(0);
  });
});

describe("mathematically eliminated", () => {
  it("marks a last-place team eliminated", () => {
    const teams = [
      team(1, 9, 1),
      team(2, 8, 2),
      team(3, 7, 3),
      team(4, 0, 10),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: [{ week: 11, homeRosterSlotId: 3, awayRosterSlotId: 4 }],
      focusWeek: 11,
    });
    const t4 = result.teams.find((t) => t.rosterSlotId === 4)!;
    expect(t4.status).toBe("eliminated");
  });
});

describe("one game remaining", () => {
  it("distinguishes own path vs requires help", () => {
    // 4 teams, 2 spots. Team 3 plays team 4; team 1 and 2 are idle.
    // Standings: 1: 8-3, 2: 8-3, 3: 7-4, 4: 6-5
    // If 3 wins → 8-4, tied with 1 and 2 on wins... 1 and 2 have 8-3 so still ahead.
    // Playoff: top 2. Team 3 needs help? Winning → 8-4, teams 1 and 2 at 8-3 stay ahead → 3 is 3rd → eliminated if they only play each other?
    // Actually 1 and 2 idle at 8-3; 3 wins to 8-4 (worse losses); 4 to 6-6.
    // Seeds: 1 and 2 at 8-3, 3 at 8-4, 4 at 6-6. Team 3 still out.
    // So team 3 requires help but help isn't available this week — eliminated if only this game?
    // Wait - team 3 max 8-4, always behind two 8-3 teams → eliminated.
    // Adjust: team 2 at 7-4 so team 3 can catch.
    const teams = [
      team(1, 8, 3),
      team(2, 7, 4),
      team(3, 7, 4),
      team(4, 6, 5),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: [
        { week: 11, homeRosterSlotId: 2, awayRosterSlotId: 3 },
      ],
      focusWeek: 11,
    });

    const t1 = result.teams.find((t) => t.rosterSlotId === 1)!;
    const t2 = result.teams.find((t) => t.rosterSlotId === 2)!;
    const t3 = result.teams.find((t) => t.rosterSlotId === 3)!;
    const t4 = result.teams.find((t) => t.rosterSlotId === 4)!;

    expect(t1.status).toBe("clinched");
    expect(t4.status).toBe("eliminated");
    // Winner of 2 vs 3 takes the last spot (8-4 vs 7-5).
    expect(["controls_own_path", "requires_help"]).toContain(t2.status);
    expect(["controls_own_path", "requires_help"]).toContain(t3.status);
    expect(t2.status).toBe("controls_own_path");
    expect(t3.status).toBe("controls_own_path");
  });
});

describe("several teams tied", () => {
  it("labels seed range as tiebreak-dependent when records tie at cutoff", () => {
    const teams = [
      team(1, 8, 5),
      team(2, 8, 5),
      team(3, 8, 5),
      team(4, 5, 8),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: [],
      focusWeek: null,
    });

    const tied = result.teams.filter((t) => t.rosterSlotId <= 3);
    for (const row of tied) {
      expect(row.seedRangeTiebreakDependent).toBe(true);
      expect(row.status).toBe("still_alive");
    }
    expect(result.teams.find((t) => t.rosterSlotId === 4)!.status).toBe("eliminated");
  });
});

describe("unusual playoff size", () => {
  it("supports 3 of 6 playoff slots", () => {
    const teams = [
      team(1, 10, 0),
      team(2, 9, 1),
      team(3, 8, 2),
      team(4, 2, 8),
      team(5, 1, 9),
      team(6, 0, 10),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 3,
      remainingMatchups: [],
      focusWeek: null,
    });
    expect(result.teams.filter((t) => t.status === "clinched").map((t) => t.rosterSlotId)).toEqual([
      1, 2, 3,
    ]);
    expect(result.teams.filter((t) => t.status === "eliminated")).toHaveLength(3);
  });
});

describe("unknown schedule", () => {
  it("does not claim own-path or requires-help", () => {
    const teams = [team(1, 8, 2), team(2, 7, 3), team(3, 6, 4), team(4, 5, 5)];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: null,
      focusWeek: 10,
    });
    for (const row of result.teams) {
      expect(["clinched", "eliminated", "still_alive"]).toContain(row.status);
      expect(row.status).not.toBe("controls_own_path");
      expect(row.status).not.toBe("requires_help");
    }
    expect(result.scheduleKnown).toBe(false);
  });
});

describe("enumeration helpers", () => {
  it("caps large remaining sets", () => {
    const teams = [team(1, 5, 5), team(2, 5, 5), team(3, 5, 5), team(4, 5, 5)];
    const games = Array.from({ length: 20 }, (_, i) => ({
      week: 10 + Math.floor(i / 2),
      homeRosterSlotId: (i % 2) + 1,
      awayRosterSlotId: (i % 2) + 3,
    }));
    expect(enumerateRemainingOutcomes(teams, games, 2, 16)).toBeNull();
  });

  it("adverse compare places focus last among ties", () => {
    const a = { rosterSlotId: 1, wins: 5, losses: 5, ties: 0, pointsFor: 1, pointsAgainst: 1 };
    const b = { rosterSlotId: 2, wins: 5, losses: 5, ties: 0, pointsFor: 1, pointsAgainst: 1 };
    expect(compareAdverseFor(1, a, b)).toBeGreaterThan(0);
    expect(compareAdverseFor(1, b, a)).toBeLessThan(0);
  });

  it("independent bounds avoid false clinch when games remain unknown", () => {
    const teams = [team(1, 8, 2), team(2, 7, 3), team(3, 7, 3)];
    const left = new Map([
      [1, 2],
      [2, 2],
      [3, 2],
    ]);
    const statuses = statusFromIndependentBounds(teams, 2, left);
    // Team 1 at min 8; others max 9 — not clinched.
    expect(statuses.get(1)!.status).toBe("still_alive");
  });
});

describe("what matters this week", () => {
  it("surfaces games involving teams still alive", () => {
    const teams = [
      team(1, 9, 1),
      team(2, 7, 3),
      team(3, 7, 3),
      team(4, 1, 9),
    ];
    const result = computePlayoffImplications({
      teams,
      playoffSlots: 2,
      remainingMatchups: [
        { week: 12, homeRosterSlotId: 2, awayRosterSlotId: 3 },
        { week: 12, homeRosterSlotId: 1, awayRosterSlotId: 4 },
      ],
      focusWeek: 12,
    });
    expect(result.whatMatters.some((w) => w.homeRosterSlotId === 2)).toBe(true);
  });
});
