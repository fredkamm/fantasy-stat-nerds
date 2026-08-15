import type {
  ChampionPreview,
  DirectoryManagerCard,
  FinishLeaderboardEntry,
  LeagueOverviewResponse,
  RivalryPreview,
  WinsLeaderboardEntry,
} from "../../shared/api/overview";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import {
  computeAllHeadToHeads,
  computeLeagueAggregateStats,
  computeManagerCareerStats,
  computeManagerSeasonStats,
  computeMedianWins,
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

  const currentManagerIds = membership?.currentManagerIds ?? [];
  const tenureByManager: Record<string, { seasons: number; playoffAppearances: number }> =
    {};

  const finishBoard = (
    map: Record<string, number>,
    seasonsByManager: Record<string, string[]>,
  ): FinishLeaderboardEntry[] =>
    Object.entries(map)
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([managerId, value]) => ({
        managerId,
        value,
        championships: aggregates.championshipsByManager[managerId] ?? 0,
        runnerUpFinishes: aggregates.runnerUpsByManager[managerId] ?? 0,
        seasons: [...(seasonsByManager[managerId] ?? [])].sort((a, b) =>
          b.localeCompare(a),
        ),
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

    tenureByManager[manager.managerId] = {
      seasons: seasonsParticipated,
      playoffAppearances,
    };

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

  const currentWinsBoard = (
    map: Record<string, number>,
    seasonsFor: (managerId: string) => number = (managerId) =>
      tenureByManager[managerId]?.seasons ?? 0,
  ): WinsLeaderboardEntry[] =>
    currentManagerIds
      .map((managerId) => ({
        managerId,
        value: map[managerId] ?? 0,
        seasons: seasonsFor(managerId),
        playoffAppearances: tenureByManager[managerId]?.playoffAppearances ?? 0,
        ...labelFor(managerId),
      }))
      .sort((a, b) => b.value - a.value || a.managerId.localeCompare(b.managerId));

  const leagueMedianEnabled = [...ctx.leagueAverageMatchBySeason.values()].some(Boolean);
  const medianRecord = leagueMedianEnabled
    ? computeMedianWins(allMatchups, ctx.leagueAverageMatchBySeason)
    : { wins: {}, seasons: {} };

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
    latestRunnerUp,
    leaderboards: {
      championships: finishBoard(
        aggregates.championshipsByManager,
        aggregates.championshipSeasonsByManager,
      ),
      runnerUps: finishBoard(
        aggregates.runnerUpsByManager,
        aggregates.runnerUpSeasonsByManager,
      ),
      careerWins: currentWinsBoard(aggregates.careerWinsByManager),
      medianWins: leagueMedianEnabled
        ? currentWinsBoard(
            medianRecord.wins,
            (managerId) => medianRecord.seasons[managerId] ?? 0,
          )
        : [],
      playoffWins: currentWinsBoard(aggregates.playoffWinsByManager),
      playoffLosses: currentWinsBoard(aggregates.playoffLossesByManager),
    },
    leagueMedianEnabled,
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

function findLatestFinish(
  chronologicalIds: string[],
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>,
  matchups: NormalizedMatchup[],
  labelFor: (id: string) => { displayName: string | null; username: string | null },
  kind: "championship" | "runnerUp",
): ChampionPreview | null {
  for (const leagueSeasonId of [...chronologicalIds].reverse()) {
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
      const matched = kind === "championship" ? stats.championship : stats.runnerUp;
      if (matched) {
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
