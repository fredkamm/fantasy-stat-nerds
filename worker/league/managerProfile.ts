import type {
  ManagerCurrentRoster,
  ManagerProfileResponse,
  ManagerRosterPlayer,
  ManagerSeasonRow,
  MostRosteredPlayer,
} from "../../shared/api/managerProfile";
import type { RivalryPreview } from "../../shared/api/overview";
import type { SeasonRoster } from "../../shared/domain/league";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import type { Player } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import { winningPercentage } from "../../shared/domain/stats";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import {
  computeAllHeadToHeads,
  computeLeagueManagerSheets,
  computeManagerSeasonStats,
  computeManagerTopPlayers,
  seasonHadPlayoffs,
} from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import { assembleLeagueAnalyticsContext } from "./assembleContext";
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
  // No draft/transaction ownership load — roster snapshots already come with members.
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId, options);
  const manager = ctx.membership?.managers.find((m) => m.managerId === managerId);
  if (!manager) {
    throw new ManagerNotInLeagueError(managerId, leagueId);
  }

  const sheets = computeLeagueManagerSheets(leagueSheetInputFrom(ctx));
  const sheet = sheets.get(managerId);
  if (!sheet) {
    throw new ManagerNotInLeagueError(managerId, leagueId);
  }

  const seasonHistory: ManagerSeasonRow[] = [];

  for (const seasonSummary of ctx.seasons) {
    const seasonMatchups = ctx.allMatchups.filter(
      (m) => m.leagueSeasonId === seasonSummary.leagueSeasonId,
    );
    const participated = seasonMatchups.some(
      (m) => m.home?.managerId === managerId || m.away?.managerId === managerId,
    );
    const snapshot = manager.seasons.find(
      (s) => s.leagueSeasonId === seasonSummary.leagueSeasonId,
    );
    if (!participated && !snapshot) continue;

    const winners = ctx.winnersBracketBySeason.get(seasonSummary.leagueSeasonId);
    const stats = computeManagerSeasonStats(seasonMatchups, managerId, {
      winnersBracket: winners,
      rosterSlotId: snapshot?.rosterSlotId,
    });

    seasonHistory.push({
      season: seasonSummary.season,
      leagueSeasonId: seasonSummary.leagueSeasonId,
      record: stats.record,
      playoffRecord: stats.playoffRecord,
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

  // Newest first for UI
  seasonHistory.reverse();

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
    mostRosteredPlayers,
    warnings: [...new Set(warnings)],
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

/**
 * Top 3 players by distinct season roster snapshots for this manager.
 * Snapshot observation only — not continuous week ownership.
 */
export function buildMostRosteredPlayers(
  managerId: string,
  rostersBySeason: Map<string, SeasonRoster[]>,
  seasons: Array<{ season: string | null; leagueSeasonId: string }>,
  playersById: ReadonlyMap<PlayerId, Player>,
  limit = 3,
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
}): ManagerCurrentRoster {
  if (input.membershipStatus !== "current") {
    return null;
  }

  const roster = input.tipRosters.find((r) => r.managerId === input.managerId);
  if (!roster) {
    return {
      leagueSeasonId: input.leagueId,
      season: input.tipSeason,
      players: [],
    };
  }

  const starterSet = new Set(roster.starterIds);
  const uniqueIds = [...new Set(roster.playerIds)];
  const players: ManagerRosterPlayer[] = uniqueIds.map((playerId) => {
    const meta = input.playersById.get(playerId);
    const fullName = meta?.fullName ?? null;
    const position = meta?.position ?? null;
    const team = meta?.team ?? null;
    const slot: ManagerRosterPlayer["slot"] = starterSet.has(playerId)
      ? "starter"
      : roster.starterIds.length > 0
        ? "bench"
        : "unknown";
    return {
      playerId,
      fullName,
      position,
      team,
      slot,
      metadataMissing: !meta || (!fullName && !position && !team),
    };
  });

  players.sort((a, b) => {
    const slotOrder = { starter: 0, unknown: 1, bench: 2 };
    if (slotOrder[a.slot] !== slotOrder[b.slot]) {
      return slotOrder[a.slot] - slotOrder[b.slot];
    }
    return (a.fullName ?? a.playerId).localeCompare(b.fullName ?? b.playerId);
  });

  return {
    leagueSeasonId: input.leagueId,
    season: input.tipSeason,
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

  const toPreview = (r: (typeof involving)[number]): RivalryPreview => {
    const aIsSelf = r.managerAId === managerId;
    const selfWins = aIsSelf ? r.winsForA : r.winsForB;
    const oppWins = aIsSelf ? r.winsForB : r.winsForA;
    const oppId = aIsSelf ? r.managerBId : r.managerAId;
    return {
      managerAId: managerId,
      managerBId: oppId,
      displayNameA: labelFor(managerId),
      displayNameB: labelFor(oppId),
      games: r.games,
      winsForA: selfWins,
      winsForB: oppWins,
      ties: r.ties,
    };
  };

  const mostPlayed = [...involving]
    .sort((a, b) => b.games - a.games)
    .slice(0, 5)
    .map(toPreview);

  const closest = [...involving]
    .filter((r) => r.games >= 2)
    .sort((a, b) => {
      const gapA = Math.abs(a.winsForA - a.winsForB);
      const gapB = Math.abs(b.winsForA - b.winsForB);
      if (gapA !== gapB) return gapA - gapB;
      return b.games - a.games;
    })
    .slice(0, 5)
    .map(toPreview);

  const playoffOpponents = [...involving]
    .filter((r) => r.playoff.wins + r.playoff.losses + r.playoff.ties > 0)
    .sort(
      (a, b) =>
        b.playoff.wins +
        b.playoff.losses +
        b.playoff.ties -
        (a.playoff.wins + a.playoff.losses + a.playoff.ties),
    )
    .slice(0, 5)
    .map(toPreview);

  return { mostPlayed, closest, playoffOpponents };
}
