import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import type {
  AssembledSeasonSummary,
  HistoryEndpointGroup,
  HistoryRequestSummary,
} from "../../shared/api/history";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { LeagueSeasonId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { mapSleeperLeagueType, sleeperAvatarUrl } from "../../shared/sleeper/display";
import { walkLeagueChain } from "../history/chain";
import { loadSeasonGroups } from "../history/groups";
import { RequestMemo } from "../history/memo";
import { createMemoizedSleeper } from "../history/memoizedClient";
import { pairNormalizedMatchups } from "../normalize/matchup";
import { normalizeLeague } from "../normalize";
import { readSettingsNumber } from "../history/bounds";
import {
  resolveLeagueMembership,
  toMembershipDto,
  type MembershipSeasonInput,
} from "../resolve/membership";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeague } from "../sleeper/schemas/league";

const ANALYTICS_GROUPS: HistoryEndpointGroup[] = [
  "leagueIdentityData",
  "settingsHistoryData",
  "leagueMemberData",
  "matchupHistoryData",
  "playoffData",
];

export type LeagueAnalyticsContext = {
  requestedLeagueId: string;
  league: DiscoveryLeagueCard;
  seasons: AssembledSeasonSummary[];
  chronologicalLeagueSeasonIds: string[];
  membership: LeagueMembershipResolutionDto | null;
  allMatchups: NormalizedMatchup[];
  winnersBracketBySeason: Map<string, PlayoffBracketMatch[]>;
  losersBracketBySeason: Map<string, PlayoffBracketMatch[]>;
  /** Sleeper settings.playoff_teams when present. */
  playoffTeamsBySeason: Map<string, number | null>;
  /** Tip-season rosters for current-member roster display. */
  tipRosters: SeasonRoster[];
  seasonsWithPlayoffs: number;
  totalPlayoffGames: number;
  warnings: string[];
  partialData: boolean;
  requestSummary: HistoryRequestSummary;
  chainStoppedReason: string | null;
};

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
 * Shared in-memory assembly for overview + manager profiles.
 * Matchups/playoffs load for every connected season (league-scoped only).
 */
export async function assembleLeagueAnalyticsContext(
  client: SleeperClient,
  requestedLeagueId: string,
  options?: { concurrency?: number },
): Promise<LeagueAnalyticsContext> {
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
  const losersBracketBySeason = new Map<string, PlayoffBracketMatch[]>();
  const playoffTeamsBySeason = new Map<string, number | null>();
  let tipRosters: SeasonRoster[] = [];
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
      groups: ANALYTICS_GROUPS,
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

    if (isTip && loaded.rosters) {
      tipRosters = loaded.rosters;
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
    if (loaded.losersBracket && loaded.losersBracket.length > 0) {
      losersBracketBySeason.set(league.leagueSeasonId, loaded.losersBracket);
    }
    playoffTeamsBySeason.set(
      league.leagueSeasonId,
      readSettingsNumber(league.settings, "playoff_teams"),
    );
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

  const stats = memo.stats();

  return {
    requestedLeagueId,
    league: leagueCard,
    seasons,
    chronologicalLeagueSeasonIds: chronological.map((s) => s.leagueSeasonId),
    membership,
    allMatchups,
    winnersBracketBySeason,
    losersBracketBySeason,
    playoffTeamsBySeason,
    tipRosters,
    seasonsWithPlayoffs,
    totalPlayoffGames,
    warnings: [...new Set(warnings)],
    partialData,
    requestSummary: {
      totalCalls: stats.totalCalls,
      uniqueKeys: stats.uniqueKeys,
      dedupedHits: stats.dedupedHits,
      entries: stats.entries,
    },
    chainStoppedReason: chain.chainStoppedReason,
  };
}
