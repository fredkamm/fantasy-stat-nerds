import type { DiscoveryLeagueCard } from "../../shared/api/discovery";
import type { SeasonRoster } from "../../shared/domain/league";
import { isUsablePreviousLeagueId, MAX_LEAGUE_CHAIN_LENGTH } from "../history/bounds";
import { RequestMemo } from "../history/memo";
import { createMemoizedSleeper, type MemoizedSleeper } from "../history/memoizedClient";
import { normalizeLeague } from "../normalize";
import { findChampionshipGame } from "../normalize/bracketPath";
import { normalizeBracketGames } from "../normalize/matchup";
import { normalizeRosters } from "../normalize/roster";
import type { SleeperClient } from "../sleeper/client";

const PARTICIPATION_LEAGUE_CONCURRENCY = 3;

export type LeagueChainStats = {
  seasonsParticipated: number | null;
  leagueAgeYears: number | null;
  championships: number | null;
};

function rosterIncludesManager(rosters: SeasonRoster[], managerId: string): boolean {
  return rosters.some(
    (roster) =>
      roster.managerId === managerId || roster.coOwnerIds.includes(managerId),
  );
}

function managerRosterSlotIds(rosters: SeasonRoster[], managerId: string): Set<number> {
  const ids = new Set<number>();
  for (const roster of rosters) {
    if (roster.managerId === managerId || roster.coOwnerIds.includes(managerId)) {
      ids.add(roster.rosterSlotId);
    }
  }
  return ids;
}

async function wonChampionship(
  sleeper: MemoizedSleeper,
  leagueSeasonId: string,
  managerId: string,
  rosters: SeasonRoster[],
): Promise<boolean> {
  const slotIds = managerRosterSlotIds(rosters, managerId);
  if (slotIds.size === 0) return false;
  try {
    const dtos = await sleeper.getWinnersBracket(leagueSeasonId);
    const games = normalizeBracketGames(dtos, {
      leagueSeasonId,
      bracket: "winners",
    });
    const final = findChampionshipGame(games);
    return final?.winnerRosterSlotId != null && slotIds.has(final.winnerRosterSlotId);
  } catch {
    return false;
  }
}

/**
 * Walk the previous_league_id chain once:
 * - leagueAgeYears = seasons successfully walked (league age)
 * - seasonsParticipated = seasons where this manager owned a roster
 * - championships = seasons this manager's roster won the title
 */
export async function measureLeagueChainForManager(
  sleeper: MemoizedSleeper,
  managerId: string,
  tip: Pick<DiscoveryLeagueCard, "leagueSeasonId" | "season" | "previousLeagueSeasonId">,
  tipRosters: SeasonRoster[] | null,
): Promise<LeagueChainStats> {
  let cursor: string | null = tip.leagueSeasonId.trim();
  if (!cursor) {
    return { seasonsParticipated: null, leagueAgeYears: null, championships: null };
  }

  const visited = new Set<string>();
  let participated = 0;
  let titles = 0;
  let walked = 0;

  while (cursor && walked < MAX_LEAGUE_CHAIN_LENGTH) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    walked += 1;

    try {
      let previousId: string | null = null;
      let rosters: SeasonRoster[];

      if (cursor === tip.leagueSeasonId && tipRosters) {
        rosters = tipRosters;
        previousId = tip.previousLeagueSeasonId;
      } else {
        const dto = await sleeper.getLeague(cursor);
        const normalized = normalizeLeague(dto);
        previousId = normalized.previousLeagueSeasonId;
        const rosterDtos = await sleeper.getLeagueRosters(cursor);
        rosters = normalizeRosters(rosterDtos, {
          leagueSeasonId: cursor,
          season: normalized.season,
        });
      }

      if (rosterIncludesManager(rosters, managerId)) {
        participated += 1;
        if (await wonChampionship(sleeper, cursor, managerId, rosters)) {
          titles += 1;
        }
      }

      cursor = isUsablePreviousLeagueId(previousId) ? previousId : null;
    } catch {
      break;
    }
  }

  if (walked === 0) {
    return { seasonsParticipated: null, leagueAgeYears: null, championships: null };
  }

  return {
    seasonsParticipated: participated,
    leagueAgeYears: walked,
    championships: titles,
  };
}

export async function enrichLeaguesWithParticipation(
  client: SleeperClient,
  managerId: string,
  leagues: DiscoveryLeagueCard[],
  tipRostersByLeagueId: Map<string, SeasonRoster[]>,
): Promise<DiscoveryLeagueCard[]> {
  if (leagues.length === 0) return leagues;

  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);

  const counts = await client.mapWithConcurrency(
    leagues,
    PARTICIPATION_LEAGUE_CONCURRENCY,
    async (league) => {
      const tipRosters = tipRostersByLeagueId.get(league.leagueSeasonId) ?? null;
      const stats = await measureLeagueChainForManager(
        sleeper,
        managerId,
        league,
        tipRosters,
      );
      return { leagueSeasonId: league.leagueSeasonId, ...stats };
    },
  );

  const byId = new Map(counts.map((row) => [row.leagueSeasonId, row]));
  return leagues.map((league) => {
    const stats = byId.get(league.leagueSeasonId);
    return {
      ...league,
      seasonsParticipated: stats?.seasonsParticipated ?? null,
      leagueAgeYears: stats?.leagueAgeYears ?? null,
      championships: stats?.championships ?? null,
    };
  });
}
