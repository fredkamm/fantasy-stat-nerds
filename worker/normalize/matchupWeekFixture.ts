import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { normalizeMatchupEntries, pairNormalizedMatchups } from "./matchup";
import { bracketFixture } from "./bracketFixtures";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";

export const MIKE = "mike";
export const TONY = "tony";

function dto(rosterId: number, matchupId: number, points: number): SleeperMatchup {
  return {
    roster_id: rosterId,
    matchup_id: matchupId,
    points,
    custom_points: null,
    starters: [],
    players: [],
  };
}

export function scoredWeek(input: {
  week: number;
  mike: number;
  tony: number;
  playoffWeekStart?: number;
  bracketed?: boolean;
}): NormalizedMatchup[] {
  const playoffWeekStart = input.playoffWeekStart ?? 15;
  const bracketed = input.bracketed ?? input.week >= playoffWeekStart;
  const entries = normalizeMatchupEntries(
    [dto(1, input.week, input.mike), dto(2, input.week, input.tony)],
    {
      leagueSeasonId: "lg-1",
      season: "2024",
      week: input.week,
      ownersByRoster: new Map([
        [1, MIKE],
        [2, TONY],
      ]),
    },
  );
  return pairNormalizedMatchups(entries, {
    settings: { playoff_week_start: playoffWeekStart },
    winnersBracket: bracketed
      ? [
          bracketFixture({
            round: 1,
            match: 1,
            placement: 1,
            team1RosterSlotId: 1,
            team2RosterSlotId: 2,
            winnerRosterSlotId: 1,
            loserRosterSlotId: 2,
          }),
        ]
      : undefined,
  });
}
