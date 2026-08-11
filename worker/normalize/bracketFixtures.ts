import { available } from "../../shared/domain/availability";
import type { PlayoffBracketMatch } from "../../shared/domain/matchup";

/** Shared empty `t*_from` fields for PlayoffBracketMatch fixtures. */
export const emptyBracketFrom = {
  team1FromWinnerMatch: null,
  team1FromLoserMatch: null,
  team2FromWinnerMatch: null,
  team2FromLoserMatch: null,
} as const;

export function bracketFixture(
  overrides: Partial<PlayoffBracketMatch> &
    Pick<PlayoffBracketMatch, "round" | "match"> & {
      team1RosterSlotId?: number | null;
      team2RosterSlotId?: number | null;
      winnerRosterSlotId?: number | null;
      loserRosterSlotId?: number | null;
    },
): PlayoffBracketMatch {
  return {
    leagueSeasonId: "lg-1",
    bracket: "winners",
    placement: null,
    team1RosterSlotId: overrides.team1RosterSlotId ?? null,
    team2RosterSlotId: overrides.team2RosterSlotId ?? null,
    winnerRosterSlotId: overrides.winnerRosterSlotId ?? null,
    loserRosterSlotId: overrides.loserRosterSlotId ?? null,
    ...emptyBracketFrom,
    availability: available(),
    ...overrides,
  };
}
