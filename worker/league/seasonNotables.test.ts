import { describe, expect, it } from "vitest";
import { notablesForSeason } from "./seasonNotables";
import type { LabelFn } from "./managerLabels";
import type { SeasonStandingRow } from "../../shared/api/seasons";
import { MIKE, scoredWeek, TONY } from "../normalize/matchupWeekFixture";

const labelFor: LabelFn = (id) => ({
  displayName: id === MIKE ? "Mike" : id === TONY ? "Tony" : (id ?? null),
  username: id ?? null,
});

function standing(
  managerId: string,
  rosterSlotId: number,
  pointsFor: number,
): SeasonStandingRow {
  return {
    manager: {
      managerId,
      displayName: managerId === MIKE ? "Mike" : "Tony",
      username: managerId,
      rosterSlotId,
      franchiseId: null,
      teamName: null,
    },
    regularSeason: { wins: 1, losses: 0, ties: 0 },
    medianRecord: null,
    overallRecord: { wins: 1, losses: 0, ties: 0 },
    pointsFor,
    pointsAgainst: 0,
    playoffAppearance: false,
    finish: null,
    championship: false,
    runnerUp: false,
  };
}

describe("notablesForSeason half-season scorers", () => {
  it("lists 1st and 2nd half top scorers immediately after highest scorer", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 7, mike: 80, tony: 110 }),
      ...scoredWeek({ week: 8, mike: 90, tony: 100 }),
      ...scoredWeek({ week: 14, mike: 80, tony: 70 }),
      ...scoredWeek({ week: 15, mike: 50, tony: 40 }),
    ];
    const notables = notablesForSeason(
      matchups,
      "lg-1",
      labelFor,
      [standing(MIKE, 1, 350), standing(TONY, 2, 370)],
      15,
    );

    expect(notables.slice(0, 3).map((item) => item.id)).toEqual([
      "highest-scorer",
      "top-first-half-scorer",
      "top-second-half-scorer",
    ]);
    expect(notables[1]).toMatchObject({
      label: "Highest 1st half scorer",
      managerLabel: "Tony",
      highlight: 200,
      detail: "Weeks 1-7 points for",
    });
    expect(notables[2]).toMatchObject({
      label: "Highest 2nd half scorer",
      managerLabel: "Mike",
      highlight: 170,
      detail: "Weeks 8-14 points for",
    });
  });

  it("omits 2nd half when playoffs start before week 8", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 120, tony: 100, playoffWeekStart: 2 }),
      ...scoredWeek({ week: 2, mike: 130, tony: 110, playoffWeekStart: 2 }),
    ];
    const notables = notablesForSeason(
      matchups,
      "lg-1",
      labelFor,
      [standing(MIKE, 1, 120), standing(TONY, 2, 100)],
      2,
    );
    expect(notables.map((item) => item.id)).not.toContain("top-second-half-scorer");
    expect(notables.find((item) => item.id === "top-first-half-scorer")?.highlight).toBe(
      120,
    );
  });

  it("labels 2nd half through the week before playoffs even if those weeks are not played yet", () => {
    const matchups = [
      ...scoredWeek({ week: 1, mike: 100, tony: 90 }),
      ...scoredWeek({ week: 8, mike: 80, tony: 70 }),
      ...scoredWeek({ week: 10, mike: 90, tony: 60 }),
    ];
    const notables = notablesForSeason(
      matchups,
      "lg-1",
      labelFor,
      [standing(MIKE, 1, 270), standing(TONY, 2, 220)],
      15,
    );
    expect(notables.find((item) => item.id === "top-second-half-scorer")).toMatchObject({
      managerLabel: "Mike",
      highlight: 170,
      detail: "Weeks 8-14 points for",
    });
  });
});
