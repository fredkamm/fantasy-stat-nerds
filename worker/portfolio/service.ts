import type { PortfolioResponse, PortfolioShare } from "../../shared/api/portfolio";
import type { SeasonRoster } from "../../shared/domain/league";
import type { Player } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import { discoverByUserId } from "../discovery/service";
import { buildUserPortfolio } from "../normalize/portfolio";
import { normalizeRosters } from "../normalize/roster";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import { enrichLeaguesWithParticipation } from "./participation";

const ROSTER_CONCURRENCY = 3;

export async function buildCurrentPortfolio(
  client: SleeperClient,
  userId: string,
): Promise<PortfolioResponse> {
  const discovery = await discoverByUserId(client, userId);
  const managerId = discovery.user.managerId;
  const leaguesDiscovered = discovery.leagues.length;
  const notes = [...discovery.notes];

  // Start the heavy catalog fetch immediately so it overlaps roster + chain work.
  const catalogPromise = getCachedPlayerCatalog(client)
    .then((playersById) => ({ ok: true as const, playersById }))
    .catch(() => ({ ok: false as const }));

  const failedLeagueIds: string[] = [];
  const loadedRosters: SeasonRoster[] = [];
  const tipRostersByLeagueId = new Map<string, SeasonRoster[]>();
  let leaguesWithRoster = 0;

  const rosterResults = await client.mapWithConcurrency(
    discovery.leagues,
    ROSTER_CONCURRENCY,
    async (league) => {
      try {
        const dtos = await client.getLeagueRosters(league.leagueSeasonId);
        const rosters = normalizeRosters(dtos, {
          leagueSeasonId: league.leagueSeasonId,
          season: league.season,
        });
        return { ok: true as const, leagueSeasonId: league.leagueSeasonId, rosters };
      } catch {
        return { ok: false as const, leagueSeasonId: league.leagueSeasonId };
      }
    },
  );

  for (const result of rosterResults) {
    if (!result.ok) {
      failedLeagueIds.push(result.leagueSeasonId);
      continue;
    }
    tipRostersByLeagueId.set(result.leagueSeasonId, result.rosters);
    const owned = result.rosters.filter(
      (roster) =>
        roster.managerId === managerId || roster.coOwnerIds.includes(managerId),
    );
    if (owned.length > 0) leaguesWithRoster += 1;
    loadedRosters.push(...result.rosters);
  }

  const leagues = await enrichLeaguesWithParticipation(
    client,
    managerId,
    discovery.leagues,
    tipRostersByLeagueId,
  );

  const leaguesLoaded = leaguesDiscovered - failedLeagueIds.length;

  let playersById: ReadonlyMap<PlayerId, Player> = new Map();
  const catalog = await catalogPromise;
  if (catalog.ok) {
    playersById = catalog.playersById;
  } else {
    notes.push("Player catalog unavailable; names and teams may be missing.");
  }

  const portfolio = buildUserPortfolio({
    managerId,
    rosters: loadedRosters,
    playersById,
    leaguesInScope: leaguesDiscovered,
  });

  const leagueById = new Map(leagues.map((league) => [league.leagueSeasonId, league]));

  const shares: PortfolioShare[] = portfolio.shares.map((share) => {
    const meta = playersById.get(share.playerId);
    const fullName = meta?.fullName ?? null;
    const position = meta?.position ?? share.positions[0] ?? null;
    const team = meta?.team ?? null;
    return {
      playerId: share.playerId,
      fullName,
      position,
      team,
      shareCount: share.shareCount,
      portfolioPercentage: share.portfolioPercentage,
      leagues: share.leagueSeasonIds.map((id) => {
        const card = leagueById.get(id);
        return {
          leagueSeasonId: id,
          name: card?.name ?? null,
          season: card?.season ?? null,
        };
      }),
      metadataMissing: !meta || (!fullName && !position && !team),
    };
  });

  const disclosure =
    failedLeagueIds.length > 0
      ? `Portfolio based on ${leaguesLoaded} of ${leaguesDiscovered} leagues.`
      : null;

  if (disclosure) notes.push(disclosure);

  return {
    user: discovery.user,
    nflSeason: discovery.nflSeason,
    previousNflSeason: discovery.previousNflSeason,
    leagues,
    notes,
    scope: "current_rosters",
    coverage: {
      leaguesDiscovered,
      leaguesLoaded,
      leaguesFailed: failedLeagueIds.length,
      failedLeagueIds,
      disclosure,
    },
    summary: {
      uniquePlayers: shares.length,
      leaguesWithRoster,
    },
    shares,
  };
}
