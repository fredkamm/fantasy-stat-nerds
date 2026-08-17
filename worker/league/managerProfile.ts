import type {
  ManagerCurrentRoster,
  ManagerProfileResponse,
  ManagerRosterPlayer,
  ManagerSeasonRow,
  MostRosteredPlayer,
} from "../../shared/api/managerProfile";
import type { RivalryPreview } from "../../shared/api/overview";
import type { PlayerId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import type { ResolvedManager } from "../../shared/domain/membership";
import type { Player } from "../../shared/domain/player";
import { combineRecords, winningPercentage } from "../../shared/domain/stats";
import { sleeperAvatarUrl, depthChartColumns, orderChartPositions } from "../../shared/sleeper/display";
import {
  awardsFromSheet,
  buildManagerFirstRoundHistory,
  computeAllHeadToHeads,
  computeLeagueManagerSheets,
  computeManagerSeasonStats,
  computeManagerTopPlayers,
  computeRosterPlayerPoints,
  computeSeasonMedianWins,
  managerHasCountableGames,
  orientSeriesTo,
  pickSeriesExtremes,
  recordFromMedian,
  rosterOwnersBySeason,
  seasonHadPlayoffs,
} from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import { assembleLeagueAnalyticsContext, type LeagueAnalyticsContext } from "./assembleContext";
import { leagueSheetInputFrom } from "./sheetInput";

export class ManagerNotInLeagueError extends Error {
  constructor(managerId: string, leagueId: string) {
    super(`Manager ${managerId} was not found in league history ${leagueId}.`);
    this.name = "ManagerNotInLeagueError";
  }
}

/**
 * League-scoped manager profile. Never mixes other leagues' stats.
 * Attribution is by managerId only — replacement owners stay separate.
 */
export async function buildManagerProfile(
  client: SleeperClient,
  leagueId: string,
  managerId: string,
  options?: { concurrency?: number },
): Promise<ManagerProfileResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId, {
    ...options,
    includeDrafts: true,
  });
  const manager = ctx.membership?.managers.find((m) => m.managerId === managerId);
  if (!manager) {
    throw new ManagerNotInLeagueError(managerId, leagueId);
  }

  const sheets = computeLeagueManagerSheets(leagueSheetInputFrom(ctx));
  const sheet = sheets.get(managerId);
  if (!sheet) {
    throw new ManagerNotInLeagueError(managerId, leagueId);
  }

  const seasonHistory = buildSeasonHistory(ctx, manager);

  const tipSnapshot =
    manager.seasons.find((s) => s.leagueSeasonId === leagueId) ??
    manager.seasons[manager.seasons.length - 1] ??
    null;

  let playersById: ReadonlyMap<PlayerId, Player> = new Map();
  const warnings = [...ctx.warnings];
  try {
    playersById = await getCachedPlayerCatalog(client);
  } catch {
    warnings.push("Player catalog unavailable; roster names may be missing.");
  }

  const currentRoster = buildCurrentRoster({
    membershipStatus: manager.membershipStatus,
    tipRosters: ctx.tipRosters,
    managerId,
    leagueId,
    tipSeason: ctx.league.season,
    playersById,
    positions: depthChartColumns(ctx.tipRosterPositions),
    pointsById: computeRosterPlayerPoints({
      tipLeagueSeasonId: leagueId,
      seasons: ctx.seasons,
      matchups: ctx.allMatchups,
    }),
  });

  const topPlayers = computeManagerTopPlayers({
    tipLeagueSeasonId: leagueId,
    seasons: ctx.seasons,
    matchups: ctx.allMatchups,
    rosterPlayerIds: currentRoster?.players.map((player) => player.playerId) ?? [],
    playersById,
  });

  const h2hPreview = buildH2hPreview(ctx.allMatchups, managerId, (id) => {
    const other = ctx.membership?.managers.find((m) => m.managerId === id);
    return other?.currentDisplayName ?? null;
  });

  const championships = sheet.championships;
  const mostRosteredPlayers = buildMostRosteredPlayers(
    managerId,
    ctx.rostersBySeason,
    ctx.seasons.map((s) => ({
      season: s.season,
      leagueSeasonId: s.leagueSeasonId,
    })),
    playersById,
  );

  const firstRoundDrafts = buildManagerFirstRoundHistory({
    managerId,
    managerLeagueSeasonIds: manager.seasons.map((s) => s.leagueSeasonId),
    drafts: ctx.drafts,
    picks: ctx.draftPicks,
    rosterOwnerBySeason: rosterOwnersBySeason(ctx.rostersBySeason),
    playersById,
  });

  return {
    league: ctx.league,
    managerId,
    displayName: manager.currentDisplayName,
    username: manager.currentUsername,
    avatarUrl: sleeperAvatarUrl(manager.currentAvatar),
    membershipStatus: manager.membershipStatus,
    teamName: tipSnapshot?.teamName ?? null,
    seasonsParticipated: manager.primarySeasons,
    championships,
    awards: awardsFromSheet(sheet),
    career: {
      seasons: manager.primarySeasons.length,
      games: sheet.h2h.wins + sheet.h2h.losses + sheet.h2h.ties,
      wins: sheet.h2h.wins,
      losses: sheet.h2h.losses,
      ties: sheet.h2h.ties,
      winningPercentage: winningPercentage(sheet.h2h),
      regularSeason: sheet.h2h,
      playoff: sheet.playoff,
      playoffWinningPercentage: winningPercentage(sheet.playoff),
      playoffAppearances: sheet.playoffAppearances,
      missedPlayoffs: sheet.missedPlayoffs,
      medianRecord: sheet.median,
      championships,
      runnerUpFinishes: sheet.runnerUpFinishes,
      pointsFor: sheet.career.regularSeasonPointsFor,
      pointsPerGame: sheet.career.pointsPerGame,
    },
    seasonHistory,
    currentRoster,
    topPlayers,
    h2hPreview,
    firstRoundDrafts,
    mostRosteredPlayers,
    warnings: [...new Set(warnings)],
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

function buildSeasonHistory(
  ctx: LeagueAnalyticsContext,
  manager: ResolvedManager,
): ManagerSeasonRow[] {
  const rows: ManagerSeasonRow[] = [];

  for (const seasonSummary of ctx.seasons) {
    const seasonMatchups = ctx.allMatchups.filter(
      (m) => m.leagueSeasonId === seasonSummary.leagueSeasonId,
    );
    const snapshot = manager.seasons.find(
      (s) => s.leagueSeasonId === seasonSummary.leagueSeasonId,
    );
    if (!managerHasCountableGames(seasonMatchups, manager.managerId) && snapshot?.role !== "primary") {
      continue;
    }

    const winners = ctx.winnersBracketBySeason.get(seasonSummary.leagueSeasonId);
    const stats = computeManagerSeasonStats(seasonMatchups, manager.managerId, {
      winnersBracket: winners,
      rosterSlotId: snapshot?.rosterSlotId,
      role: snapshot?.role,
    });
    const medianRecord = recordFromMedian(
      computeSeasonMedianWins(
        seasonMatchups,
        ctx.leagueAverageMatchBySeason,
        seasonSummary.leagueSeasonId,
      ),
      manager.managerId,
    );

    rows.push({
      season: seasonSummary.season,
      leagueSeasonId: seasonSummary.leagueSeasonId,
      record: stats.record,
      playoffRecord: stats.playoffRecord,
      medianRecord,
      overallRecord: medianRecord ? combineRecords(stats.record, medianRecord) : stats.record,
      finish: stats.finish,
      playoffAppearance: stats.playoffAppearance,
      championship: stats.championship,
      runnerUp: stats.runnerUp,
      playoffField: seasonHadPlayoffs(winners ?? [], seasonMatchups),
      status: seasonSummary.status ?? null,
      isCurrentSeason: seasonSummary.isCurrentSeason,
      teamName: snapshot?.teamName ?? null,
      displayName: snapshot?.displayName ?? manager.currentDisplayName ?? null,
      username: snapshot?.username ?? manager.currentUsername ?? null,
      pointsFor: stats.pointsFor,
    });
  }

  rows.reverse();
  return rows;
}

/**
 * Top 5 players by distinct season roster snapshots for this manager.
 * Snapshot observation only — not continuous week ownership.
 */
export function buildMostRosteredPlayers(
  managerId: string,
  rostersBySeason: Map<string, SeasonRoster[]>,
  seasons: Array<{ season: string | null; leagueSeasonId: string }>,
  playersById: ReadonlyMap<PlayerId, Player>,
  limit = 5,
): MostRosteredPlayer[] {
  const seasonKeys = new Map<string, Set<string>>();

  for (const [leagueSeasonId, rosters] of rostersBySeason) {
    const seasonLabel =
      seasons.find((s) => s.leagueSeasonId === leagueSeasonId)?.season ??
      leagueSeasonId;
    for (const roster of rosters) {
      if (roster.managerId !== managerId) continue;
      for (const playerId of roster.playerIds) {
        const set = seasonKeys.get(playerId) ?? new Set();
        set.add(seasonLabel);
        seasonKeys.set(playerId, set);
      }
    }
  }

  return [...seasonKeys.entries()]
    .map(([playerId, seasonsSeen]) => {
      const meta = playersById.get(playerId);
      return {
        playerId,
        fullName: meta?.fullName ?? null,
        position: meta?.position ?? null,
        team: meta?.team ?? null,
        seasonCount: seasonsSeen.size,
      };
    })
    .sort(
      (a, b) =>
        b.seasonCount - a.seasonCount ||
        (a.fullName ?? a.playerId).localeCompare(b.fullName ?? b.playerId),
    )
    .slice(0, limit);
}

function buildCurrentRoster(input: {
  membershipStatus: string;
  tipRosters: SeasonRoster[];
  managerId: string;
  leagueId: string;
  tipSeason: string | null;
  playersById: ReadonlyMap<PlayerId, Player>;
  positions: string[] | null;
  pointsById: Map<string, number> | null;
}): ManagerCurrentRoster {
  if (input.membershipStatus !== "current") {
    return null;
  }

  const roster = input.tipRosters.find((r) => r.managerId === input.managerId);
  if (!roster) {
    return {
      leagueSeasonId: input.leagueId,
      season: input.tipSeason,
      positions: input.positions ?? [],
      players: [],
    };
  }

  const starterSet = new Set(roster.starterIds.map(String));
  const uniqueIds = [...new Set(roster.playerIds.map(String))];
  const players: ManagerRosterPlayer[] = uniqueIds.map((playerId) => {
    const meta = input.playersById.get(playerId);
    const fullName = meta?.fullName ?? null;
    const position = meta?.position ?? null;
    const team = meta?.team ?? null;
    const slot: ManagerRosterPlayer["slot"] = starterSet.has(playerId)
      ? "starter"
      : starterSet.size > 0
        ? "bench"
        : "unknown";
    return {
      playerId,
      fullName,
      position,
      fantasyPositions: meta?.fantasyPositions ?? [],
      team,
      slot,
      points: input.pointsById == null ? null : (input.pointsById.get(playerId) ?? 0),
      metadataMissing: !meta || (!fullName && !position && !team),
    };
  });

  const positions =
    input.positions && input.positions.length > 0
      ? input.positions
      : orderChartPositions(players.map((player) => player.position));

  return {
    leagueSeasonId: input.leagueId,
    season: input.tipSeason,
    positions,
    players,
  };
}

function buildH2hPreview(
  matchups: NormalizedMatchup[],
  managerId: string,
  labelFor: (id: string) => string | null,
): ManagerProfileResponse["h2hPreview"] {
  const involving = computeAllHeadToHeads(matchups).filter(
    (r) => r.managerAId === managerId || r.managerBId === managerId,
  );

  const toPreview = (
    r: (typeof involving)[number],
    split: "regular" | "playoff",
  ): RivalryPreview => {
    const oriented = orientSeriesTo(r, managerId, split);
    return {
      managerAId: managerId,
      managerBId: oriented.opponentId,
      displayNameA: labelFor(managerId),
      displayNameB: labelFor(oriented.opponentId),
      games: oriented.games,
      winsForA: oriented.wins,
      winsForB: oriented.losses,
      ties: oriented.ties,
    };
  };

  // One regular-season series per opponent — Best / Worst / Most played all sort this list.
  const h2h = involving
    .map((r) => toPreview(r, "regular"))
    .filter((row) => row.games > 0);

  const mostPlayed = [...h2h].sort((a, b) => b.games - a.games).slice(0, 5);

  const playoffOpponents = involving
    .map((r) => toPreview(r, "playoff"))
    .filter((row) => row.games > 0)
    .sort((a, b) => b.games - a.games)
    .slice(0, 5);

  const { bestRecord, worstRecord } = pickSeriesExtremes(h2h);

  return { mostPlayed, playoffOpponents, bestRecord, worstRecord };
}
