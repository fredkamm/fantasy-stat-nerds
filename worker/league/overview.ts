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
  computeLeagueManagerSheets,
  computeManagerSeasonStats,
  leagueMedianEnabled as medianFlagOn,
  seriesRecord,
} from "../analytics";
import { includeInMemberDirectory } from "../../shared/domain/membership";
import { emptyRecord } from "../../shared/domain/stats";
import type { SleeperClient } from "../sleeper/client";
import { assembleLeagueAnalyticsContext } from "./assembleContext";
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

  const currentManagerIds = membership?.currentManagerIds ?? [];

  const championshipsByManager: Record<string, number> = {};
  const runnerUpsByManager: Record<string, number> = {};
  const championshipSeasonsByManager: Record<string, string[]> = {};
  const runnerUpSeasonsByManager: Record<string, string[]> = {};
  for (const [managerId, sheet] of sheets) {
    championshipsByManager[managerId] = sheet.championships;
    runnerUpsByManager[managerId] = sheet.runnerUpFinishes;
    championshipSeasonsByManager[managerId] = sheet.championshipSeasons;
    runnerUpSeasonsByManager[managerId] = sheet.runnerUpSeasons;
  }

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
        championships: championshipsByManager[managerId] ?? 0,
        runnerUpFinishes: runnerUpsByManager[managerId] ?? 0,
        seasons: [...(seasonsByManager[managerId] ?? [])].sort((a, b) =>
          b.localeCompare(a),
        ),
        ...labelFor(managerId),
      }));

  const rivalries: RivalryPreview[] = computeAllHeadToHeads(allMatchups)
    .map((r) => ({ r, rec: seriesRecord(r, "regular") }))
    .filter(({ rec }) => rec.games >= 2)
    .sort(
      (a, b) =>
        b.rec.games - a.rec.games ||
        b.rec.winsForA + b.rec.winsForB - (a.rec.winsForA + a.rec.winsForB),
    )
    .slice(0, 5)
    .map(({ r, rec }) => ({
      managerAId: r.managerAId,
      managerBId: r.managerBId,
      displayNameA: labelFor(r.managerAId).displayName,
      displayNameB: labelFor(r.managerBId).displayName,
      games: rec.games,
      winsForA: rec.winsForA,
      winsForB: rec.winsForB,
      ties: rec.ties,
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
      coOwnerSeasons: manager.coOwnerSeasons,
    };
  });

  const currentWinsBoard = (
    valueFor: (managerId: string) => number,
    recordFor: (managerId: string) => { wins: number; losses: number; ties: number },
    seasonsFor: (managerId: string) => number,
  ): WinsLeaderboardEntry[] =>
    currentManagerIds
      .map((managerId) => {
        const sheet = sheets.get(managerId);
        return {
          managerId,
          value: valueFor(managerId),
          record: recordFor(managerId),
          seasons: seasonsFor(managerId),
          playoffAppearances: sheet?.playoffAppearances ?? 0,
          ...labelFor(managerId),
        };
      })
      .sort((a, b) => b.value - a.value || a.managerId.localeCompare(b.managerId));

  return {
    league: leagueCard,
    seasonsTracked: ctx.seasons.length,
    currentSeasonStatus: leagueCard.status,
    membershipCounts: {
      current: managers.filter((m) => m.membershipStatus === "current").length,
      former: managers.filter((m) => m.membershipStatus === "former").length,
    },
    totalHistoricalMatchups: countableGames,
    playoffHistory: {
      seasonsWithPlayoffs: ctx.seasonsWithPlayoffs,
      totalPlayoffGames: ctx.totalPlayoffGames,
    },
    latestChampion,
    latestRunnerUp,
    leaderboards: {
      championships: finishBoard(championshipsByManager, championshipSeasonsByManager),
      runnerUps: finishBoard(runnerUpsByManager, runnerUpSeasonsByManager),
      careerWins: currentWinsBoard(
        (id) => sheets.get(id)?.h2h.wins ?? 0,
        (id) => sheets.get(id)?.h2h ?? emptyRecord(),
        (id) => sheets.get(id)?.seasonsParticipated ?? 0,
      ),
      medianWins: leagueMedianEnabled
        ? currentWinsBoard(
            (id) => sheets.get(id)?.median?.wins ?? 0,
            (id) => sheets.get(id)?.median ?? emptyRecord(),
            (id) => sheets.get(id)?.medianSeasons ?? 0,
          )
        : [],
      playoffWins: currentWinsBoard(
        (id) => sheets.get(id)?.playoff.wins ?? 0,
        (id) => sheets.get(id)?.playoff ?? emptyRecord(),
        (id) => sheets.get(id)?.seasonsParticipated ?? 0,
      ),
      playoffLosses: currentWinsBoard(
        (id) => sheets.get(id)?.playoff.losses ?? 0,
        (id) => sheets.get(id)?.playoff ?? emptyRecord(),
        (id) => sheets.get(id)?.seasonsParticipated ?? 0,
      ),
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
