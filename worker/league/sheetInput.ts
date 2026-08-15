import type { LeagueSheetInput } from "../analytics/statSheet";
import type { LeagueAnalyticsContext } from "./assembleContext";

/** Shared input so every league page uses the same manager stat sheet. */
export function leagueSheetInputFrom(ctx: LeagueAnalyticsContext): LeagueSheetInput {
  return {
    matchups: ctx.allMatchups,
    leagueSeasons: ctx.seasons,
    winnersBracketBySeason: ctx.winnersBracketBySeason,
    leagueAverageMatchBySeason: ctx.leagueAverageMatchBySeason,
    managers: (ctx.membership?.managers ?? []).map((manager) => ({
      managerId: manager.managerId,
      snapshots: manager.seasons,
    })),
  };
}
