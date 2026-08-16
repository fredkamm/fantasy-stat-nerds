import type { AssembledSeasonSummary } from "../../shared/api/history";
import type { LeagueAnalyticsContext } from "./assembleContext";

export class SeasonNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeasonNotFoundError";
  }
}

export class MatchupNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MatchupNotFoundError";
  }
}

export function resolveSeasonSummary(
  ctx: LeagueAnalyticsContext,
  seasonParam: string,
): AssembledSeasonSummary {
  const raw = seasonParam.trim();
  if (!raw) throw new SeasonNotFoundError("Season is required.");

  if (raw === "current") {
    const current =
      ctx.seasons.find((s) => s.isCurrentSeason) ??
      ctx.seasons[ctx.seasons.length - 1] ??
      null;
    if (!current) throw new SeasonNotFoundError("No seasons found for this league.");
    return current;
  }

  const bySeason = ctx.seasons.find((s) => s.season === raw);
  if (bySeason) return bySeason;
  const byId = ctx.seasons.find((s) => s.leagueSeasonId === raw);
  if (byId) return byId;
  throw new SeasonNotFoundError(`Season ${raw} was not found in this league history.`);
}
