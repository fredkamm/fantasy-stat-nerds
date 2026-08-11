import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import type {
  AssembledSeasonSummary,
  HistoryEndpointGroup,
} from "../../shared/api/history";
import type {
  ChampionPreview,
  DirectoryManagerCard,
  LeaderboardEntry,
  LeagueOverviewResponse,
  RivalryPreview,
} from "../../shared/api/overview";
import type { LeagueSeasonId } from "../../shared/domain/ids";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { mapSleeperLeagueType, sleeperAvatarUrl } from "../../shared/sleeper/display";
import {
  computeAllHeadToHeads,
  computeLeagueAggregateStats,
  computeManagerCareerStats,
  computeManagerSeasonStats,
} from "../analytics";
import { walkLeagueChain } from "../history/chain";
import { loadSeasonGroups } from "../history/groups";
import { RequestMemo } from "../history/memo";
import { createMemoizedSleeper } from "../history/memoizedClient";
import { pairNormalizedMatchups } from "../normalize/matchup";
import { normalizeLeague } from "../normalize";
import {
  resolveLeagueMembership,
  toMembershipDto,
  type MembershipSeasonInput,
} from "../resolve/membership";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeague } from "../sleeper/schemas/league";

const OVERVIEW_GROUPS: HistoryEndpointGroup[] = [
  "leagueIdentityData",
  "settingsHistoryData",
  "leagueMemberData",
  "matchupHistoryData",
  "playoffData",
];

function toLeagueCard(dto: SleeperLeague): DiscoveryLeagueCard {
  const league = normalizeLeague(dto);
  return {
    leagueSeasonId: league.leagueSeasonId,
    name: league.name,
    season: league.season,
    status: league.status,
    sport: league.sport,
    totalRosters: league.totalRosters,
    avatar: league.avatar,
    avatarUrl: sleeperAvatarUrl(league.avatar),
    leagueType: mapSleeperLeagueType(league.settings),
    previousLeagueSeasonId: league.previousLeagueSeasonId,
    fromAdjacentSeason: false,
  };
}

/**
 * Assemble league overview + member directory with career analytics.
 * Matchups/playoffs load for every connected season (not tip-only).
 */
export async function buildLeagueOverview(
  client: SleeperClient,
  requestedLeagueId: string,
  options?: { concurrency?: number },
): Promise<LeagueOverviewResponse> {
  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);
  const concurrency = options?.concurrency ?? 3;

  const tipDto = await sleeper.getLeague(requestedLeagueId);
  const leagueCard = toLeagueCard(tipDto);

  const chain = await walkLeagueChain(sleeper, requestedLeagueId);
  const nflState = await sleeper.getNflState().catch(() => null);
  const currentSeasonLabel = nflState?.league_season ?? nflState?.season ?? null;

  const chronological = [...chain.seasonsNewestFirst].reverse();
  const warnings = [...chain.warnings];
  let partialData = chain.partialData;

  const seasons: AssembledSeasonSummary[] = [];
  const membershipInputs: MembershipSeasonInput[] = [];
  const allMatchups: NormalizedMatchup[] = [];
  const winnersBracketBySeason = new Map<string, PlayoffBracketMatch[]>();
  let seasonsWithPlayoffs = 0;
  let totalPlayoffGames = 0;

  for (const league of chronological) {
    const isTip = league.leagueSeasonId === requestedLeagueId;
    const isCurrentSeason =
      currentSeasonLabel != null &&
      league.season != null &&
      league.season === currentSeasonLabel;

    const loaded = await loadSeasonGroups({
      sleeper,
      league,
      groups: OVERVIEW_GROUPS,
      nflState,
      isCurrentSeason,
      concurrency,
    });

    if (loaded.warnings.length > 0) {
      warnings.push(...loaded.warnings);
      partialData = true;
    }

    seasons.push({
      leagueSeasonId: league.leagueSeasonId,
      season: league.season,
      name: league.name,
      status: league.status,
      totalRosters: league.totalRosters,
      previousLeagueSeasonId: league.previousLeagueSeasonId,
      role: isTip ? "requested" : "historical",
      isCurrentSeason,
      groupsLoaded: loaded.groupsLoaded,
      warnings: loaded.warnings,
      memberCount: loaded.members?.length ?? null,
      rosterCount: loaded.rosters?.length ?? null,
      matchupWeekCount: loaded.matchupsByWeek
        ? Object.keys(loaded.matchupsByWeek).length
        : null,
      winnersBracketGames: loaded.winnersBracket?.length ?? null,
      losersBracketGames: loaded.losersBracket?.length ?? null,
      draftCount: null,
      transactionRoundCount: null,
    });

    if (loaded.members && loaded.rosters) {
      membershipInputs.push({
        season: league.season ?? "unknown",
        leagueSeasonId: league.leagueSeasonId,
        isTip,
        members: loaded.members,
        rosters: loaded.rosters,
      });
    }

    const ownersByRoster = new Map<number, string | null>();
    for (const roster of loaded.rosters ?? []) {
      ownersByRoster.set(roster.rosterSlotId, roster.managerId);
    }

    if (loaded.matchupsByWeek) {
      for (const entries of Object.values(loaded.matchupsByWeek)) {
        const withOwners = entries.map((entry) => ({
          ...entry,
          managerId: entry.managerId ?? ownersByRoster.get(entry.rosterSlotId) ?? null,
        }));
        const paired = pairNormalizedMatchups(withOwners, {
          settings: league.settings,
          winnersBracket: loaded.winnersBracket ?? undefined,
          losersBracket: loaded.losersBracket ?? undefined,
        });
        allMatchups.push(...paired);
      }
    }

    if (loaded.winnersBracket && loaded.winnersBracket.length > 0) {
      winnersBracketBySeason.set(league.leagueSeasonId, loaded.winnersBracket);
      seasonsWithPlayoffs += 1;
      totalPlayoffGames += loaded.winnersBracket.length + (loaded.losersBracket?.length ?? 0);
    }
  }

  const membership =
    membershipInputs.length > 0
      ? toMembershipDto(
          resolveLeagueMembership({
            leagueHistoryId: `history:${requestedLeagueId}`,
            requestedLeagueId: requestedLeagueId as LeagueSeasonId,
            seasons: membershipInputs,
          }),
        )
      : null;

  if (membership) warnings.push(...membership.warnings);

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
    chronological.map((s) => s.leagueSeasonId),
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
      championships: aggregates.championshipsByManager[manager.managerId] ?? 0,
      coOwnerSeasons: manager.coOwnerSeasons,
    };
  });

  const stats = memo.stats();

  return {
    league: leagueCard,
    seasonsTracked: seasons.length,
    currentSeasonStatus: leagueCard.status,
    membershipCounts: {
      current: membership?.currentManagerIds.length ?? 0,
      former: membership?.formerManagerIds.length ?? 0,
    },
    totalHistoricalMatchups: countableGames,
    playoffHistory: {
      seasonsWithPlayoffs,
      totalPlayoffGames,
    },
    latestChampion,
    leaderboards: {
      championships: topN(aggregates.championshipsByManager, 5),
      careerWins: topN(aggregates.careerWinsByManager, 5),
      playoffWins: topN(aggregates.playoffWinsByManager, 5),
    },
    topRivalries: rivalries,
    seasonTimeline: [...seasons].reverse(), // newest first for UI timeline
    managers,
    franchises: membership?.franchises ?? [],
    vacantRosters: membership?.vacantRosters ?? [],
    warnings: [...new Set(warnings)],
    partialData,
    analyticsAvailable,
    requestSummary: {
      totalCalls: stats.totalCalls,
      uniqueKeys: stats.uniqueKeys,
      dedupedHits: stats.dedupedHits,
      entries: stats.entries,
    },
    chainStoppedReason: chain.chainStoppedReason,
  };
}

function findLatestChampion(
  newestFirstIds: string[],
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>,
  matchups: NormalizedMatchup[],
  labelFor: (id: string) => { displayName: string | null; username: string | null },
): ChampionPreview | null {
  // chronological was oldest→newest; reverse ids for newest-first search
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
