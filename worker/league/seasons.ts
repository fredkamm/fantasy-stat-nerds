import type {
  SeasonDetailResponse,
  SeasonListItem,
  SeasonsHubResponse,
} from "../../shared/api/seasons";
import type { AssembledSeasonSummary } from "../../shared/api/history";
import { findChampionshipGame } from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import {
  assembleLeagueAnalyticsContext,
  type LeagueAnalyticsContext,
} from "./assembleContext";
import { labelFactory } from "./managerLabels";
import { buildPlayoffLeaderboard, PLAYOFF_SAMPLE_MINIMUM } from "./playoffLeaderboard";
import { buildChampionRefs, buildWinnersRounds } from "./seasonBracket";
import { notablesForSeason } from "./seasonNotables";
import { resolveSeasonSummary } from "./seasonResolve";
import { rosterOwnerMap } from "./seasonScores";
import { buildSeasonStandings } from "./seasonStandings";

export { PLAYOFF_SAMPLE_MINIMUM };
export { buildMatchupDetail } from "./seasonMatchup";
export { MatchupNotFoundError, SeasonNotFoundError } from "./seasonResolve";

function toListItem(
  summary: AssembledSeasonSummary,
  ctx: LeagueAnalyticsContext,
): SeasonListItem {
  return {
    season: summary.season,
    leagueSeasonId: summary.leagueSeasonId,
    name: summary.name,
    status: summary.status,
    isCurrentSeason: summary.isCurrentSeason,
    leagueSize: summary.totalRosters ?? summary.rosterCount,
    playoffSize: ctx.playoffTeamsBySeason.get(summary.leagueSeasonId) ?? null,
  };
}

export async function buildSeasonsHub(
  client: SleeperClient,
  leagueId: string,
): Promise<SeasonsHubResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const labelFor = labelFactory(ctx.membership);

  return {
    league: ctx.league,
    playoffLeaderboard: buildPlayoffLeaderboard(ctx, labelFor),
    playoffSampleMinimum: PLAYOFF_SAMPLE_MINIMUM,
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

export async function buildSeasonDetail(
  client: SleeperClient,
  leagueId: string,
  seasonParam: string,
): Promise<SeasonDetailResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const labelFor = labelFactory(ctx.membership);
  const summary = resolveSeasonSummary(ctx, seasonParam);
  const listItem = toListItem(summary, ctx);
  const seasonMatchups = ctx.allMatchups.filter(
    (m) => m.leagueSeasonId === summary.leagueSeasonId,
  );
  const winners = ctx.winnersBracketBySeason.get(summary.leagueSeasonId) ?? [];
  const championship = findChampionshipGame(winners);
  const { champion, runnerUp } = buildChampionRefs(
    seasonMatchups,
    winners,
    ctx.membership,
    labelFor,
    summary.leagueSeasonId,
  );
  const standings = buildSeasonStandings(
    ctx,
    seasonMatchups,
    winners,
    summary.leagueSeasonId,
    labelFor,
  );
  const winnersRounds = buildWinnersRounds(
    winners,
    championship,
    rosterOwnerMap(seasonMatchups),
    ctx.membership,
    labelFor,
    summary.leagueSeasonId,
    seasonMatchups,
  );

  return {
    league: ctx.league,
    season: listItem,
    summary: {
      regularSeasonGames: seasonMatchups.filter(
        (m) => m.countsAsGame && m.stage === "regular",
      ).length,
      playoffGames: seasonMatchups.filter((m) => m.countsAsGame && m.stage === "playoffs")
        .length,
    },
    standings,
    champion,
    runnerUp,
    bracket: {
      available: winnersRounds.some((round) => round.games.length > 0),
      winnersRounds,
    },
    notables: notablesForSeason(
      seasonMatchups,
      leagueId,
      labelFor,
      standings,
      ctx.playoffWeekStartBySeason.get(summary.leagueSeasonId) ?? null,
    ),
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}
