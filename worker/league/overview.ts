import type {
  DirectoryManagerCard,
  LeagueOverviewResponse,
} from "../../shared/api/overview";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import {
  awardsFromSheet,
  computeLeagueManagerSheets,
  leagueMedianEnabled as medianFlagOn,
} from "../analytics";
import { includeInMemberDirectory } from "../../shared/domain/membership";
import { emptyRecord } from "../../shared/domain/stats";
import type { SleeperClient } from "../sleeper/client";
import { assembleLeagueAnalyticsContext } from "./assembleContext";
import { buildOverviewLeaderboards, findLatestFinish } from "./overviewBoards";
import { leagueSheetInputFrom } from "./sheetInput";

/**
 * Assemble league overview + member directory with career analytics.
 */
export async function buildLeagueOverview(
  client: SleeperClient,
  requestedLeagueId: string,
  options?: { concurrency?: number },
): Promise<LeagueOverviewResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, requestedLeagueId, options);
  const { membership, allMatchups, winnersBracketBySeason, league: leagueCard } = ctx;

  const sheets = computeLeagueManagerSheets(leagueSheetInputFrom(ctx));
  const countableGames = allMatchups.filter((m) => m.countsAsGame).length;
  const analyticsAvailable = countableGames > 0;
  const leagueMedianEnabled = medianFlagOn(ctx.leagueAverageMatchBySeason);

  const labelFor = (managerId: string) => {
    const manager = membership?.managers.find((m) => m.managerId === managerId);
    return {
      displayName: manager?.currentDisplayName ?? null,
      username: manager?.currentUsername ?? null,
    };
  };

  const latestChampion = findLatestFinish(
    ctx.chronologicalLeagueSeasonIds,
    winnersBracketBySeason,
    allMatchups,
    labelFor,
    "championship",
  );
  const latestRunnerUp = findLatestFinish(
    ctx.chronologicalLeagueSeasonIds,
    winnersBracketBySeason,
    allMatchups,
    labelFor,
    "runnerUp",
  );

  const managers: DirectoryManagerCard[] = (membership?.managers ?? [])
    .filter((manager) =>
      includeInMemberDirectory({
        membershipStatus: manager.membershipStatus,
        primarySeasons: manager.primarySeasons,
      }),
    )
    .map((manager) => {
      const sheet = sheets.get(manager.managerId);
      const tipSnapshot =
        manager.seasons.find((s) => s.leagueSeasonId === requestedLeagueId) ??
        manager.seasons[manager.seasons.length - 1] ??
        null;

      return {
        managerId: manager.managerId,
        displayName: manager.currentDisplayName,
        username: manager.currentUsername,
        avatarUrl: sleeperAvatarUrl(manager.currentAvatar),
        teamName: tipSnapshot?.teamName ?? null,
        membershipStatus: manager.membershipStatus,
        seasons: manager.primarySeasons,
        careerRecord: sheet?.h2h ?? emptyRecord(),
        medianRecord: sheet?.median ?? null,
        playoffRecord: sheet?.playoff ?? emptyRecord(),
        missedPlayoffs: sheet?.missedPlayoffs ?? 0,
        championships: sheet?.championships ?? 0,
        awards: awardsFromSheet(sheet),
        coOwnerSeasons: manager.coOwnerSeasons,
      };
    });

  const inProgressSeasonIds = new Set(
    ctx.seasons
      .filter((season) => season.isCurrentSeason && season.status !== "complete")
      .map((season) => season.leagueSeasonId),
  );

  return {
    league: leagueCard,
    seasonsTracked: ctx.seasons.length,
    currentSeasonStatus: leagueCard.status,
    membershipCounts: {
      current: managers.filter((m) => m.membershipStatus === "current").length,
      former: managers.filter((m) => m.membershipStatus === "former").length,
    },
    playoffHistory: {
      seasonsWithPlayoffs: ctx.seasonsWithPlayoffs,
      totalPlayoffGames: ctx.totalPlayoffGames,
    },
    latestChampion,
    latestRunnerUp,
    leaderboards: buildOverviewLeaderboards({
      sheets,
      currentManagerIds: membership?.currentManagerIds ?? [],
      allMatchups,
      inProgressSeasonIds,
      leagueMedianEnabled,
      labelFor,
    }),
    leagueMedianEnabled,
    seasonTimeline: [...ctx.seasons].reverse(),
    managers,
    franchises: membership?.franchises ?? [],
    vacantRosters: membership?.vacantRosters ?? [],
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    analyticsAvailable,
    requestSummary: ctx.requestSummary,
    chainStoppedReason: ctx.chainStoppedReason,
  };
}
