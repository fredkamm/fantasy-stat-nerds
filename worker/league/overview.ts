import type {
  ChampionPreview,
  DirectoryManagerCard,
  LeaderboardEntry,
  LeagueOverviewResponse,
  RivalryPreview,
} from "../../shared/api/overview";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import {
  computeAllHeadToHeads,
  computeLeagueAggregateStats,
  computeManagerCareerStats,
  computeManagerSeasonStats,
} from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import { assembleLeagueAnalyticsContext } from "./assembleContext";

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

  const aggregates = computeLeagueAggregateStats(allMatchups, {
    winnersBracketBySeason,
  });
  const countableGames = allMatchups.filter((m) => m.countsAsGame).length;
  const analyticsAvailable = countableGames > 0;

  const labelFor = (managerId: string) => {
    const manager = membership?.managers.find((m) => m.managerId === managerId);
    return {
      displayName: manager?.currentDisplayName ?? null,
      username: manager?.currentUsername ?? null,
    };
  };

  const topN = (map: Record<string, number>, n: number): LeaderboardEntry[] =>
    Object.entries(map)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, n)
      .map(([managerId, value]) => ({
        managerId,
        value,
        ...labelFor(managerId),
      }));

  const rivalries: RivalryPreview[] = computeAllHeadToHeads(allMatchups)
    .filter((r) => r.games >= 2)
    .sort((a, b) => b.games - a.games || b.winsForA + b.winsForB - (a.winsForA + a.winsForB))
    .slice(0, 5)
    .map((r) => ({
      managerAId: r.managerAId,
      managerBId: r.managerBId,
      displayNameA: labelFor(r.managerAId).displayName,
      displayNameB: labelFor(r.managerBId).displayName,
      games: r.games,
      winsForA: r.winsForA,
      winsForB: r.winsForB,
      ties: r.ties,
    }));

  const latestChampion = findLatestChampion(
    ctx.chronologicalLeagueSeasonIds,
    winnersBracketBySeason,
    allMatchups,
    labelFor,
  );

  const managers: DirectoryManagerCard[] = (membership?.managers ?? []).map((manager) => {
    const career = computeManagerCareerStats(allMatchups, manager.managerId);
    const tipSnapshot =
      manager.seasons.find((s) => s.leagueSeasonId === requestedLeagueId) ??
      manager.seasons[manager.seasons.length - 1] ??
      null;

    let seasonsParticipated = 0;
    let playoffAppearances = 0;
    for (const seasonSummary of ctx.seasons) {
      const seasonMatchups = allMatchups.filter(
        (m) => m.leagueSeasonId === seasonSummary.leagueSeasonId,
      );
      const participated = seasonMatchups.some(
        (m) =>
          m.home?.managerId === manager.managerId ||
          m.away?.managerId === manager.managerId,
      );
      const snapshot = manager.seasons.find(
        (s) => s.leagueSeasonId === seasonSummary.leagueSeasonId,
      );
      if (!participated && !snapshot) continue;
      seasonsParticipated += 1;
      const stats = computeManagerSeasonStats(seasonMatchups, manager.managerId, {
        winnersBracket: winnersBracketBySeason.get(seasonSummary.leagueSeasonId),
      });
      if (stats.playoffAppearance) playoffAppearances += 1;
    }

    return {
      managerId: manager.managerId,
      displayName: manager.currentDisplayName,
      username: manager.currentUsername,
      avatarUrl: sleeperAvatarUrl(manager.currentAvatar),
      teamName: tipSnapshot?.teamName ?? null,
      membershipStatus: manager.membershipStatus,
      seasons: manager.primarySeasons,
      careerRecord: {
        wins: career.wins,
        losses: career.losses,
        ties: career.ties,
      },
      playoffRecord: {
        wins: career.playoff.wins,
        losses: career.playoff.losses,
        ties: career.playoff.ties,
      },
      missedPlayoffs: Math.max(0, seasonsParticipated - playoffAppearances),
      championships: aggregates.championshipsByManager[manager.managerId] ?? 0,
      coOwnerSeasons: manager.coOwnerSeasons,
    };
  });

  return {
    league: leagueCard,
    seasonsTracked: ctx.seasons.length,
    currentSeasonStatus: leagueCard.status,
    membershipCounts: {
      current: membership?.currentManagerIds.length ?? 0,
      former: membership?.formerManagerIds.length ?? 0,
    },
    totalHistoricalMatchups: countableGames,
    playoffHistory: {
      seasonsWithPlayoffs: ctx.seasonsWithPlayoffs,
      totalPlayoffGames: ctx.totalPlayoffGames,
    },
    latestChampion,
    leaderboards: {
      championships: topN(aggregates.championshipsByManager, 5),
      careerWins: topN(aggregates.careerWinsByManager, 5),
      playoffWins: topN(aggregates.playoffWinsByManager, 5),
    },
    topRivalries: rivalries,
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

function findLatestChampion(
  newestFirstIds: string[],
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>,
  matchups: NormalizedMatchup[],
  labelFor: (id: string) => { displayName: string | null; username: string | null },
): ChampionPreview | null {
  for (const leagueSeasonId of [...newestFirstIds].reverse()) {
    const bracket = winnersBracketBySeason.get(leagueSeasonId);
    if (!bracket || bracket.length === 0) continue;
    const seasonMatchups = matchups.filter((m) => m.leagueSeasonId === leagueSeasonId);
    const managerIds = new Set<string>();
    for (const m of seasonMatchups) {
      if (m.home?.managerId) managerIds.add(m.home.managerId);
      if (m.away?.managerId) managerIds.add(m.away.managerId);
    }
    for (const managerId of managerIds) {
      const stats = computeManagerSeasonStats(seasonMatchups, managerId, {
        winnersBracket: bracket,
      });
      if (stats.championship) {
        const labels = labelFor(managerId);
        return {
          season: seasonMatchups[0]?.season ?? null,
          leagueSeasonId,
          managerId,
          displayName: labels.displayName,
          username: labels.username,
        };
      }
    }
  }
  return null;
}
