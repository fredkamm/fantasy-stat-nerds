import { describe, expect, it } from "vitest";
import {
  buildLeagueHistory,
  buildUserPortfolio,
  inferFranchisesFromRosterContinuity,
  managerTenuresOnFranchise,
  normalizeDraft,
  normalizeDraftPicks,
  normalizeLeague,
  normalizeLeagueUsers,
  normalizeMatchupEntries,
  normalizePlayerCatalog,
  normalizeRosters,
  normalizeSleeperUser,
  normalizeTransactions,
  normalizeTradedPicks,
  pairNormalizedMatchups,
  toManager,
} from "./index";
import type { SleeperUser } from "../sleeper/schemas/user";
import type {
  SleeperLeague,
  SleeperLeagueUser,
  SleeperRoster,
} from "../sleeper/schemas/league";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";
import { emptyBracketFrom } from "./bracketFixtures";

const mikeId = "manager-mike";
const tonyId = "manager-tony";

describe("normalizeSleeperUser", () => {
  it("keeps identity on user_id when username and display name change", () => {
    const before: SleeperUser = {
      user_id: "u-1",
      username: "old_handle",
      display_name: "Old Name",
      avatar: null,
      is_bot: false,
      metadata: null,
      mystery_field: "ignored-by-domain",
    };
    const after: SleeperUser = {
      ...before,
      username: "new_handle",
      display_name: "New Name",
    };

    const a = normalizeSleeperUser(before);
    const b = normalizeSleeperUser(after);

    expect(a.managerId).toBe("u-1");
    expect(b.managerId).toBe("u-1");
    expect(a.username).toBe("old_handle");
    expect(b.username).toBe("new_handle");
    expect(toManager(a).managerId).toBe(toManager(b).managerId);
  });

  it("marks missing user_id unavailable", () => {
    const user = normalizeSleeperUser({
      user_id: "",
      username: "x",
      display_name: "X",
      avatar: null,
      is_bot: false,
      metadata: null,
    });
    expect(user.availability.status).toBe("unavailable");
  });
});

describe("owner replacement + franchise continuity", () => {
  it("represents Mike 2022-23 and Tony 2024 on one franchise", () => {
    const slices = [
      seasonSlice("2024", "lg-2024", tonyId),
      seasonSlice("2023", "lg-2023", mikeId),
      seasonSlice("2022", "lg-2022", mikeId),
    ];

    const franchises = inferFranchisesFromRosterContinuity(slices, {
      leagueHistoryId: "history:lg-2024",
    });
    expect(franchises).toHaveLength(1);
    const franchise = franchises[0];
    expect(franchise.seasons.map((s) => s.season)).toEqual(["2022", "2023", "2024"]);
    expect(franchise.seasons.map((s) => s.managerId)).toEqual([mikeId, mikeId, tonyId]);

    const tenures = managerTenuresOnFranchise(franchise);
    expect(tenures).toEqual(
      expect.arrayContaining([
        { managerId: mikeId, seasons: ["2022", "2023"] },
        { managerId: tonyId, seasons: ["2024"] },
      ]),
    );
  });
});

describe("rosters + members", () => {
  it("supports co-owners without treating them as primary identity", () => {
    const [normalized] = normalizeRosters(
      [
        roster({
          roster_id: 1,
          owner_id: mikeId,
          co_owners: [tonyId],
          league_id: "lg-1",
        }),
      ],
      { leagueSeasonId: "lg-1", season: "2024" },
    );
    expect(normalized.managerId).toBe(mikeId);
    expect(normalized.coOwnerIds).toEqual([tonyId]);
    expect(normalized.availability.status).toBe("available");
  });

  it("marks missing owner as partial, not fake manager", () => {
    const [normalized] = normalizeRosters(
      [roster({ roster_id: 7, owner_id: null, league_id: "lg-1" })],
      { leagueSeasonId: "lg-1", season: "2024" },
    );
    expect(normalized.managerId).toBeNull();
    expect(normalized.availability.status).toBe("partial");
  });

  it("normalizes unusual roster counts without inventing owners", () => {
    const dtos = Array.from({ length: 16 }, (_, i) =>
      roster({ roster_id: i + 1, owner_id: `u-${i + 1}`, league_id: "lg-big" }),
    );
    const normalized = normalizeRosters(dtos, {
      leagueSeasonId: "lg-big",
      season: "2024",
    });
    expect(normalized).toHaveLength(16);
    expect(normalized.every((r) => r.managerId?.startsWith("u-"))).toBe(true);
  });

  it("normalizes league users with commissioner flag", () => {
    const users: SleeperLeagueUser[] = [
      {
        user_id: mikeId,
        display_name: "Mike",
        avatar: null,
        is_owner: true,
        is_bot: false,
        league_id: "lg-1",
        metadata: null,
      },
    ];
    const members = normalizeLeagueUsers(users, {
      leagueSeasonId: "lg-1",
      season: "2024",
    });
    expect(members[0]?.isCommissioner).toBe(true);
    expect(members[0]?.managerId).toBe(mikeId);
  });
});

describe("matchups", () => {
  it("handles malformed matchup input without inventing scores", () => {
    const entries = normalizeMatchupEntries(
      [{ roster_id: Number.NaN, matchup_id: 1, points: 100 } as SleeperMatchup],
      { leagueSeasonId: "lg-1", week: 3, season: "2024" },
    );
    expect(entries[0]?.availability.status).toBe("unavailable");
    expect(entries[0]?.points.kind).toBe("unavailable");
  });

  it("uses explicit custom_points override including zero", () => {
    const [entry] = normalizeMatchupEntries(
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 99.5,
          custom_points: 0,
          starters: [],
          players: [],
        },
      ],
      { leagueSeasonId: "lg-1", week: 1, season: "2024" },
    );
    expect(entry.points).toEqual({ kind: "value", value: 0 });
    expect(entry.customPoints).toBe(0);
    expect(entry.sourcePoints).toBe(99.5);
  });

  it("pairs matchups and classifies bye/incomplete/malformed", () => {
    const entries = normalizeMatchupEntries(
      [
        { roster_id: 1, matchup_id: 10, points: 110.25, starters: [], players: [] },
        { roster_id: 2, matchup_id: 10, points: 100.1, starters: [], players: [] },
        { roster_id: 3, matchup_id: null, points: 90, starters: [], players: [] },
        { roster_id: 4, matchup_id: 11, points: 80, starters: [], players: [] },
      ],
      {
        leagueSeasonId: "lg-1",
        week: 1,
        season: "2024",
        ownersByRoster: new Map([
          [1, mikeId],
          [2, tonyId],
          [3, "u-3"],
          [4, "u-4"],
        ]),
      },
    );
    const paired = pairNormalizedMatchups(entries, {
      settings: { playoff_week_start: 15 },
    });
    const complete = paired.find((m) => m.matchupPairId === 10);
    expect(complete?.kind).toBe("two_team");
    expect(complete?.countsAsGame).toBe(true);
    expect(complete?.outcomeForHome).toBe("win");
    expect(complete?.stage).toBe("regular");

    const bye = paired.find((m) => m.matchupPairId === 11);
    expect(bye?.kind).toBe("bye");
    expect(bye?.countsAsGame).toBe(false);

    const incomplete = paired.find((m) => m.matchupPairId === null);
    expect(incomplete?.kind).toBe("unknown");
    expect(incomplete?.availability.status).toBe("partial");
  });

  it("does not count unplayed 0-0 shells as ties", () => {
    const entries = normalizeMatchupEntries(
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 0,
          custom_points: null,
          starters: [],
          players: [],
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 0,
          custom_points: null,
          starters: [],
          players: [],
        },
      ],
      { leagueSeasonId: "lg-1", week: 1, season: "2026" },
    );
    const [matchup] = pairNormalizedMatchups(entries, {
      settings: { playoff_week_start: 15 },
    });
    expect(matchup?.kind).toBe("incomplete");
    expect(matchup?.completed).toBe(false);
    expect(matchup?.countsAsGame).toBe(false);
    expect(matchup?.outcomeForHome).toBe("unavailable");
  });

  it("counts a 0-0 when a commissioner custom_points override is present", () => {
    const entries = normalizeMatchupEntries(
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 12,
          custom_points: 0,
          starters: [],
          players: [],
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 8,
          custom_points: 0,
          starters: [],
          players: [],
        },
      ],
      { leagueSeasonId: "lg-1", week: 1, season: "2026" },
    );
    const [matchup] = pairNormalizedMatchups(entries);
    expect(matchup?.countsAsGame).toBe(true);
    expect(matchup?.outcomeForHome).toBe("tie");
  });

  it("counts a game once any player has a non-zero score", () => {
    const entries = normalizeMatchupEntries(
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 10,
          custom_points: null,
          starters: [],
          players: ["4046"],
          players_points: { "4046": 10 },
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 0,
          custom_points: null,
          starters: [],
          players: [],
        },
      ],
      { leagueSeasonId: "lg-1", week: 1, season: "2026" },
    );
    const [matchup] = pairNormalizedMatchups(entries);
    expect(matchup?.countsAsGame).toBe(true);
    expect(matchup?.outcomeForHome).toBe("win");
  });

  it("does not finalize a scored matchup while the NFL week is still in progress", () => {
    const entries = normalizeMatchupEntries(
      [
        {
          roster_id: 1,
          matchup_id: 1,
          points: 174.4,
          custom_points: null,
          starters: [],
          players: [],
        },
        {
          roster_id: 2,
          matchup_id: 1,
          points: 143.74,
          custom_points: null,
          starters: [],
          players: [],
        },
      ],
      { leagueSeasonId: "lg-1", week: 3, season: "2026" },
    );
    const [matchup] = pairNormalizedMatchups(entries, { weekInProgress: true });
    expect(matchup?.kind).toBe("incomplete");
    expect(matchup?.completed).toBe(false);
    expect(matchup?.countsAsGame).toBe(false);
    expect(matchup?.outcomeForHome).toBe("unavailable");
  });

  it("classifies winners vs losers bracket matchups without mixing", () => {
    const entries = normalizeMatchupEntries(
      [
        { roster_id: 1, matchup_id: 20, points: 120, starters: [], players: [] },
        { roster_id: 2, matchup_id: 20, points: 100, starters: [], players: [] },
        { roster_id: 3, matchup_id: 21, points: 90, starters: [], players: [] },
        { roster_id: 4, matchup_id: 21, points: 80, starters: [], players: [] },
      ],
      { leagueSeasonId: "lg-1", week: 15, season: "2024" },
    );
    const paired = pairNormalizedMatchups(entries, {
      settings: { playoff_week_start: 15 },
      winnersBracket: [
        {
          leagueSeasonId: "lg-1",
          bracket: "winners",
          round: 1,
          match: 1,
          placement: 1,
          team1RosterSlotId: 1,
          team2RosterSlotId: 2,
          winnerRosterSlotId: 1,
          loserRosterSlotId: 2,
          ...emptyBracketFrom,
          availability: { status: "available" },
        },
      ],
      losersBracket: [
        {
          leagueSeasonId: "lg-1",
          bracket: "losers",
          round: 1,
          match: 1,
          placement: null,
          team1RosterSlotId: 3,
          team2RosterSlotId: 4,
          winnerRosterSlotId: 3,
          loserRosterSlotId: 4,
          ...emptyBracketFrom,
          availability: { status: "available" },
        },
      ],
    });
    expect(paired.find((m) => m.matchupPairId === 20)?.stage).toBe("playoffs");
    expect(paired.find((m) => m.matchupPairId === 21)?.stage).toBe("consolation");
  });

  it("treats winners-bracket 3rd/5th place games as consolation, not playoffs", () => {
    const entries = normalizeMatchupEntries(
      [
        { roster_id: 1, matchup_id: 30, points: 110, starters: [], players: [] },
        { roster_id: 2, matchup_id: 30, points: 100, starters: [], players: [] },
        { roster_id: 3, matchup_id: 31, points: 95, starters: [], players: [] },
        { roster_id: 4, matchup_id: 31, points: 90, starters: [], players: [] },
      ],
      { leagueSeasonId: "lg-1", week: 17, season: "2024" },
    );
    const paired = pairNormalizedMatchups(entries, {
      settings: { playoff_week_start: 15 },
      winnersBracket: [
        {
          leagueSeasonId: "lg-1",
          bracket: "winners",
          round: 3,
          match: 6,
          placement: 1,
          team1RosterSlotId: 1,
          team2RosterSlotId: 2,
          winnerRosterSlotId: 1,
          loserRosterSlotId: 2,
          ...emptyBracketFrom,
          availability: { status: "available" },
        },
        {
          leagueSeasonId: "lg-1",
          bracket: "winners",
          round: 3,
          match: 7,
          placement: 3,
          team1RosterSlotId: 3,
          team2RosterSlotId: 4,
          winnerRosterSlotId: 3,
          loserRosterSlotId: 4,
          ...emptyBracketFrom,
          availability: { status: "available" },
        },
      ],
    });
    expect(paired.find((m) => m.matchupPairId === 30)?.stage).toBe("playoffs");
    expect(paired.find((m) => m.matchupPairId === 31)?.stage).toBe("consolation");
  });

  it("does not count post-elimination winners-bracket games as playoffs", () => {
    // 8-team style: R1 losers play each other in R2 with p still null.
    const winnersBracket = [
      {
        leagueSeasonId: "lg-1",
        bracket: "winners" as const,
        round: 1,
        match: 1,
        placement: null,
        team1RosterSlotId: 1,
        team2RosterSlotId: 2,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 2,
        ...emptyBracketFrom,
        availability: { status: "available" as const },
      },
      {
        leagueSeasonId: "lg-1",
        bracket: "winners" as const,
        round: 1,
        match: 2,
        placement: null,
        team1RosterSlotId: 3,
        team2RosterSlotId: 4,
        winnerRosterSlotId: 3,
        loserRosterSlotId: 4,
        ...emptyBracketFrom,
        availability: { status: "available" as const },
      },
      {
        leagueSeasonId: "lg-1",
        bracket: "winners" as const,
        round: 2,
        match: 3,
        placement: null,
        team1RosterSlotId: 1,
        team2RosterSlotId: 3,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 3,
        ...emptyBracketFrom,
        availability: { status: "available" as const },
      },
      {
        leagueSeasonId: "lg-1",
        bracket: "winners" as const,
        round: 2,
        match: 4,
        placement: null,
        team1RosterSlotId: 2,
        team2RosterSlotId: 4,
        winnerRosterSlotId: 2,
        loserRosterSlotId: 4,
        ...emptyBracketFrom,
        availability: { status: "available" as const },
      },
      {
        leagueSeasonId: "lg-1",
        bracket: "winners" as const,
        round: 3,
        match: 5,
        placement: 1,
        team1RosterSlotId: 1,
        team2RosterSlotId: 5,
        winnerRosterSlotId: 1,
        loserRosterSlotId: 5,
        ...emptyBracketFrom,
        availability: { status: "available" as const },
      },
    ];

    const r1 = pairNormalizedMatchups(
      normalizeMatchupEntries(
        [
          { roster_id: 1, matchup_id: 10, points: 100, starters: [], players: [] },
          { roster_id: 2, matchup_id: 10, points: 90, starters: [], players: [] },
        ],
        { leagueSeasonId: "lg-1", week: 15, season: "2024" },
      ),
      { settings: { playoff_week_start: 15 }, winnersBracket },
    );
    const r2Losers = pairNormalizedMatchups(
      normalizeMatchupEntries(
        [
          { roster_id: 2, matchup_id: 11, points: 110, starters: [], players: [] },
          { roster_id: 4, matchup_id: 11, points: 100, starters: [], players: [] },
        ],
        { leagueSeasonId: "lg-1", week: 16, season: "2024" },
      ),
      { settings: { playoff_week_start: 15 }, winnersBracket },
    );
    const r2Winners = pairNormalizedMatchups(
      normalizeMatchupEntries(
        [
          { roster_id: 1, matchup_id: 12, points: 120, starters: [], players: [] },
          { roster_id: 3, matchup_id: 12, points: 110, starters: [], players: [] },
        ],
        { leagueSeasonId: "lg-1", week: 16, season: "2024" },
      ),
      { settings: { playoff_week_start: 15 }, winnersBracket },
    );

    expect(r1[0]?.stage).toBe("playoffs");
    expect(r2Winners[0]?.stage).toBe("playoffs");
    expect(r2Losers[0]?.stage).toBe("consolation");
  });

  it("treats games as regular when playoff start week is missing", () => {
    const paired = pairNormalizedMatchups(
      normalizeMatchupEntries(
        [
          { roster_id: 1, matchup_id: 1, points: 100, starters: [], players: [] },
          { roster_id: 2, matchup_id: 1, points: 90, starters: [], players: [] },
        ],
        { leagueSeasonId: "lg-1", week: 16, season: "2024" },
      ),
      { settings: {} },
    );
    expect(paired[0]?.stage).toBe("regular");
  });

  it("leaves unbracketed playoff-week games unclassified", () => {
    const paired = pairNormalizedMatchups(
      normalizeMatchupEntries(
        [
          { roster_id: 1, matchup_id: 1, points: 100, starters: [], players: [] },
          { roster_id: 2, matchup_id: 1, points: 90, starters: [], players: [] },
        ],
        { leagueSeasonId: "lg-1", week: 15, season: "2024" },
      ),
      { settings: { playoff_week_start: 15 } },
    );
    expect(paired[0]?.stage).toBe("unknown");
  });

  it("tolerates unknown Sleeper fields via passthrough DTOs", () => {
    const league = normalizeLeague({
      league_id: "lg-1",
      name: "Dynasty",
      status: "in_season",
      sport: "nfl",
      season: "2024",
      season_type: "regular",
      total_rosters: 12,
      draft_id: "d-1",
      previous_league_id: null,
      avatar: null,
      settings: null,
      scoring_settings: null,
      roster_positions: null,
      metadata: null,
      brand_new_sleeper_field: { nested: true },
    } as SleeperLeague);
    expect(league.leagueSeasonId).toBe("lg-1");
    expect(league.availability.status).toBe("available");
  });
});

describe("league history + drafts + players", () => {
  it("marks broken previous_league_id chains as partial", () => {
    const tip = normalizeLeague(
      leagueDto({ league_id: "lg-2024", previous_league_id: "missing" }),
    );
    const history = buildLeagueHistory([tip]);
    expect(history.availability.status).toBe("partial");
  });

  it("normalizes draft, picks, traded picks, transactions, and player catalog", () => {
    const draft = normalizeDraft({
      draft_id: "d-1",
      league_id: "lg-1",
      season: "2024",
      season_type: "regular",
      status: "complete",
      type: "snake",
      sport: "nfl",
      start_time: 1,
      settings: null,
      metadata: null,
      draft_order: { [mikeId]: 1 },
      slot_to_roster_id: { "1": 4 },
    });
    expect(draft.draftId).toBe("d-1");
    expect(draft.draftOrder?.[mikeId]).toBe(1);
    expect(draft.slotToRosterId?.["1"]).toBe(4);

    const picks = normalizeDraftPicks([
      {
        draft_id: "d-1",
        pick_no: 1,
        round: 1,
        draft_slot: 1,
        roster_id: 4,
        player_id: "4046",
        picked_by: mikeId,
        is_keeper: false,
        metadata: {
          first_name: "Patrick",
          last_name: "Mahomes",
          position: "QB",
        },
      },
    ]);
    expect(picks[0]?.managerId).toBe(mikeId);
    expect(picks[0]?.playerName).toBe("Patrick Mahomes");
    expect(picks[0]?.position).toBe("QB");

    const traded = normalizeTradedPicks([
      {
        season: "2025",
        round: 1,
        roster_id: 4,
        owner_id: 2,
        previous_owner_id: 4,
        draft_id: "d-2",
      },
    ]);
    expect(traded[0]?.ownerRosterSlotId).toBe(2);

    const txs = normalizeTransactions([
      {
        transaction_id: "t-1",
        type: "trade",
        status: "complete",
        created: 1,
        leg: 1,
        creator: mikeId,
        adds: { "4046": 1 },
        drops: null,
        draft_picks: null,
        waiver_budget: null,
        roster_ids: [1, 2],
        consenter_ids: null,
        settings: null,
        metadata: null,
      },
    ]);
    expect(txs[0]?.creatorManagerId).toBe(mikeId);

    const catalog = normalizePlayerCatalog({
      "4046": {
        player_id: "4046",
        first_name: "Patrick",
        last_name: "Mahomes",
        full_name: "Patrick Mahomes",
        position: "QB",
        team: "KC",
        status: "Active",
        active: true,
        number: 15,
        fantasy_positions: ["QB"],
      },
    });
    expect(catalog[0]?.playerId).toBe("4046");

    const portfolio = buildUserPortfolio({
      managerId: mikeId,
      leaguesInScope: 1,
      rosters: seasonSlice("2024", "lg-1", mikeId).rosters.map((r) => ({
        ...r,
        playerIds: ["4046"],
      })),
    });
    expect(portfolio.shares[0]?.playerId).toBe("4046");
    expect(portfolio.shares[0]?.shareCount).toBe(1);
    expect(portfolio.shares[0]?.portfolioPercentage).toBe(1);
  });

  it("handles missing optional player fields without zeros", () => {
    const [player] = normalizePlayerCatalog({
      x: {
        player_id: "x",
        first_name: null,
        last_name: null,
        full_name: null,
        position: null,
        team: null,
        status: null,
        active: null,
        number: null,
        fantasy_positions: null,
      },
    });
    expect(player.fullName).toBeNull();
    expect(player.active).toBeNull();
  });
});

function roster(
  overrides: Partial<SleeperRoster> & Pick<SleeperRoster, "roster_id">,
): SleeperRoster {
  return {
    owner_id: null,
    league_id: null,
    players: null,
    starters: null,
    reserve: null,
    taxi: null,
    keepers: null,
    co_owners: null,
    settings: null,
    metadata: null,
    ...overrides,
  };
}

function seasonSlice(season: string, leagueSeasonId: string, ownerId: string) {
  return {
    season,
    leagueSeasonId,
    rosters: normalizeRosters(
      [
        roster({
          roster_id: 4,
          owner_id: ownerId,
          league_id: leagueSeasonId,
          players: ["4046"],
        }),
      ],
      { leagueSeasonId, season },
    ),
  };
}

function leagueDto(
  overrides: Partial<SleeperLeague> & Pick<SleeperLeague, "league_id">,
): SleeperLeague {
  return {
    name: "Test",
    status: "complete",
    sport: "nfl",
    season: "2024",
    season_type: "regular",
    total_rosters: 12,
    draft_id: null,
    previous_league_id: null,
    avatar: null,
    settings: null,
    scoring_settings: null,
    roster_positions: null,
    metadata: null,
    ...overrides,
  };
}
