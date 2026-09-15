import { describe, expect, it } from "vitest";
import { resolveLeagueMembership } from "./membership";
import type { SeasonMember, SeasonRoster } from "../../shared/domain/league";
import type { MembershipSeasonInput } from "./membership";

const mike = "manager-mike";
const tony = "manager-tony";
const sam = "manager-sam";

function member(
  overrides: Partial<SeasonMember> &
    Pick<SeasonMember, "managerId" | "leagueSeasonId" | "season">,
): SeasonMember {
  return {
    username: null,
    displayName: overrides.displayName ?? overrides.managerId,
    teamName: null,
    avatar: null,
    isCommissioner: false,
    isBot: false,
    availability: { status: "available" },
    ...overrides,
  };
}

function roster(
  overrides: Partial<SeasonRoster> &
    Pick<SeasonRoster, "rosterSlotId" | "leagueSeasonId" | "season" | "managerId">,
): SeasonRoster {
  return {
    coOwnerIds: [],
    playerIds: [],
    starterIds: [],
    reserveIds: [],
    taxiIds: [],
    settings: null,
    availability: { status: "available" },
    ...overrides,
  };
}

function season(input: {
  season: string;
  leagueSeasonId: string;
  isTip?: boolean;
  members: SeasonMember[];
  rosters: SeasonRoster[];
}): MembershipSeasonInput {
  return {
    season: input.season,
    leagueSeasonId: input.leagueSeasonId,
    isTip: input.isTip ?? false,
    members: input.members,
    rosters: input.rosters,
  };
}

describe("resolveLeagueMembership", () => {
  it("keeps manager identity stable across username and display name changes", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2023",
          leagueSeasonId: "lg-2023",
          members: [
            member({
              managerId: mike,
              leagueSeasonId: "lg-2023",
              season: "2023",
              username: "old_handle",
              displayName: "Old Mike",
              teamName: "Team A",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2023",
              season: "2023",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [
            member({
              managerId: mike,
              leagueSeasonId: "lg-2024",
              season: "2024",
              username: "new_handle",
              displayName: "New Mike",
              teamName: "Team Renamed",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: mike,
            }),
          ],
        }),
      ],
    });

    expect(resolution.managers).toHaveLength(1);
    expect(resolution.managers[0]?.managerId).toBe(mike);
    expect(resolution.managers[0]?.currentUsername).toBe("new_handle");
    expect(resolution.managers[0]?.currentDisplayName).toBe("New Mike");
    expect(resolution.managers[0]?.seasons.map((s) => s.teamName)).toEqual([
      "Team A",
      "Team Renamed",
    ]);
    expect(resolution.managers[0]?.membershipStatus).toBe("current");
  });

  it("handles owner replacement without merging managers", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2022",
          leagueSeasonId: "lg-2022",
          members: [
            member({
              managerId: mike,
              leagueSeasonId: "lg-2022",
              season: "2022",
              displayName: "Mike",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 4,
              leagueSeasonId: "lg-2022",
              season: "2022",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2023",
          leagueSeasonId: "lg-2023",
          members: [
            member({
              managerId: mike,
              leagueSeasonId: "lg-2023",
              season: "2023",
              displayName: "Mike",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 4,
              leagueSeasonId: "lg-2023",
              season: "2023",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [
            member({
              managerId: tony,
              leagueSeasonId: "lg-2024",
              season: "2024",
              displayName: "Tony",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 4,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: tony,
            }),
          ],
        }),
      ],
    });

    const mikeResolved = resolution.managers.find((m) => m.managerId === mike);
    const tonyResolved = resolution.managers.find((m) => m.managerId === tony);
    expect(mikeResolved?.primarySeasons).toEqual(["2022", "2023"]);
    expect(mikeResolved?.membershipStatus).toBe("former");
    expect(tonyResolved?.primarySeasons).toEqual(["2024"]);
    expect(tonyResolved?.membershipStatus).toBe("current");
    expect(resolution.franchises).toHaveLength(1);
    expect(resolution.franchises[0]?.seasons.map((s) => s.managerId)).toEqual([
      mike,
      mike,
      tony,
    ]);
    expect(resolution.franchises[0]?.ownerChanges).toEqual([
      {
        fromSeason: "2023",
        toSeason: "2024",
        fromManagerId: mike,
        toManagerId: tony,
      },
    ]);
    expect(resolution.franchises[0]?.confidence).toBe("high");
  });

  it("supports returning original owner after replacement", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2025",
      seasons: [
        season({
          season: "2023",
          leagueSeasonId: "lg-2023",
          members: [
            member({ managerId: mike, leagueSeasonId: "lg-2023", season: "2023" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2023",
              season: "2023",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          members: [
            member({ managerId: tony, leagueSeasonId: "lg-2024", season: "2024" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: tony,
            }),
          ],
        }),
        season({
          season: "2025",
          leagueSeasonId: "lg-2025",
          isTip: true,
          members: [
            member({ managerId: mike, leagueSeasonId: "lg-2025", season: "2025" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2025",
              season: "2025",
              managerId: mike,
            }),
          ],
        }),
      ],
    });

    expect(resolution.managers.find((m) => m.managerId === mike)?.primarySeasons).toEqual(
      ["2023", "2025"],
    );
    expect(resolution.managers.find((m) => m.managerId === mike)?.membershipStatus).toBe(
      "current",
    );
    expect(resolution.managers.find((m) => m.managerId === tony)?.membershipStatus).toBe(
      "former",
    );
  });

  it("marks new tip-only managers as current and historical-only as former", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2023",
          leagueSeasonId: "lg-2023",
          members: [
            member({ managerId: mike, leagueSeasonId: "lg-2023", season: "2023" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2023",
              season: "2023",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [
            member({ managerId: sam, leagueSeasonId: "lg-2024", season: "2024" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: sam,
            }),
          ],
        }),
      ],
    });

    expect(resolution.currentManagerIds).toEqual([sam]);
    expect(resolution.formerManagerIds).toEqual([mike]);
  });

  it("preserves co-owners without treating them as primary attribution seasons", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [
            member({
              managerId: mike,
              leagueSeasonId: "lg-2024",
              season: "2024",
              displayName: "Mike",
            }),
            member({
              managerId: tony,
              leagueSeasonId: "lg-2024",
              season: "2024",
              displayName: "Tony",
            }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: mike,
              coOwnerIds: [tony],
            }),
          ],
        }),
      ],
    });

    expect(resolution.managers.find((m) => m.managerId === mike)?.primarySeasons).toEqual(
      ["2024"],
    );
    expect(resolution.managers.find((m) => m.managerId === tony)?.primarySeasons).toEqual(
      [],
    );
    expect(resolution.managers.find((m) => m.managerId === tony)?.coOwnerSeasons).toEqual(
      ["2024"],
    );
    expect(resolution.managers.find((m) => m.managerId === tony)?.membershipStatus).toBe(
      "current",
    );
  });

  it("marks missing owners as vacant without inventing people", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [],
          rosters: [
            roster({
              rosterSlotId: 7,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: null,
            }),
          ],
        }),
      ],
    });

    expect(resolution.managers).toEqual([]);
    expect(resolution.vacantRosters).toHaveLength(1);
    expect(resolution.vacantRosters[0]?.rosterSlotId).toBe(7);
  });

  it("keeps roster owner when league user entry is missing", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [],
          rosters: [
            roster({
              rosterSlotId: 2,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: mike,
            }),
          ],
        }),
      ],
    });

    expect(resolution.managers[0]?.managerId).toBe(mike);
    expect(resolution.managers[0]?.currentDisplayName).toBeNull();
    expect(resolution.warnings.some((w) => w.includes("missing from league users"))).toBe(
      true,
    );
  });

  it("notes league expansion and contraction", () => {
    const resolution = resolveLeagueMembership({
      leagueHistoryId: "history:tip",
      requestedLeagueId: "lg-2024",
      seasons: [
        season({
          season: "2023",
          leagueSeasonId: "lg-2023",
          members: [
            member({ managerId: mike, leagueSeasonId: "lg-2023", season: "2023" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2023",
              season: "2023",
              managerId: mike,
            }),
          ],
        }),
        season({
          season: "2024",
          leagueSeasonId: "lg-2024",
          isTip: true,
          members: [
            member({ managerId: mike, leagueSeasonId: "lg-2024", season: "2024" }),
            member({ managerId: sam, leagueSeasonId: "lg-2024", season: "2024" }),
          ],
          rosters: [
            roster({
              rosterSlotId: 1,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: mike,
            }),
            roster({
              rosterSlotId: 2,
              leagueSeasonId: "lg-2024",
              season: "2024",
              managerId: sam,
            }),
          ],
        }),
      ],
    });

    expect(resolution.warnings.some((w) => w.includes("roster count changed"))).toBe(
      true,
    );
    expect(resolution.franchises.length).toBeGreaterThanOrEqual(1);
  });
});
