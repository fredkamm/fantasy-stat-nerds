import type {
  MatchupDetailResponse,
  MatchupPlayerScoreDto,
  SeasonMatchupSideDto,
} from "../../shared/api/seasons";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { computeHeadToHead, findChampionshipGame, seriesRecord } from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import { assembleLeagueAnalyticsContext } from "./assembleContext";
import { labelFactory, type LabelFn, seasonManagerRef, teamNameFor } from "./managerLabels";
import { MatchupNotFoundError, resolveSeasonSummary } from "./seasonResolve";
import { scoreValue } from "./seasonScores";

function sideDto(
  entry: NormalizedMatchup["home"],
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
): SeasonMatchupSideDto | null {
  if (!entry) return null;
  return {
    manager: seasonManagerRef(entry.managerId, labelFor, {
      rosterSlotId: entry.rosterSlotId,
      franchiseId: entry.franchiseId,
      teamName: teamNameFor(membership, entry.managerId, leagueSeasonId),
    }),
    score: scoreValue(entry),
    rosterSlotId: entry.rosterSlotId,
  };
}

function playerScores(entry: NormalizedMatchup["home"]): MatchupPlayerScoreDto[] {
  if (!entry) return [];
  const starterSet = new Set(entry.starterIds);
  const points = entry.playersPoints;
  if (points) {
    return Object.entries(points)
      .map(([playerId, value]) => ({
        playerId,
        points: value,
        isStarter: starterSet.has(playerId),
      }))
      .sort((a, b) => Number(b.isStarter) - Number(a.isStarter) || (b.points ?? -1) - (a.points ?? -1));
  }
  if (entry.starterIds.length > 0 && entry.starterPoints.length > 0) {
    return entry.starterIds.map((playerId, index) => ({
      playerId,
      points: entry.starterPoints[index] ?? null,
      isStarter: true,
    }));
  }
  return entry.starterIds.map((playerId) => ({
    playerId,
    points: null,
    isStarter: true,
  }));
}

export async function buildMatchupDetail(
  client: SleeperClient,
  leagueId: string,
  seasonParam: string,
  week: number,
  matchupPairId: number,
): Promise<MatchupDetailResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const labelFor = labelFactory(ctx.membership);
  const summary = resolveSeasonSummary(ctx, seasonParam);
  const matchup = ctx.allMatchups.find(
    (m) =>
      m.leagueSeasonId === summary.leagueSeasonId &&
      m.week === week &&
      m.matchupPairId === matchupPairId,
  );
  if (!matchup) {
    throw new MatchupNotFoundError(
      `Matchup week ${week} / pair ${matchupPairId} was not found for this season.`,
    );
  }

  const winners = ctx.winnersBracketBySeason.get(summary.leagueSeasonId) ?? [];
  const championship = findChampionshipGame(winners);

  const homeId = matchup.home?.managerId ?? null;
  const awayId = matchup.away?.managerId ?? null;
  let isChampionshipMeeting = false;
  if (
    championship &&
    matchup.stage === "playoffs" &&
    championship.winnerRosterSlotId != null &&
    championship.loserRosterSlotId != null
  ) {
    const slots = new Set(
      [matchup.home?.rosterSlotId, matchup.away?.rosterSlotId].filter(
        (id): id is number => typeof id === "number",
      ),
    );
    isChampionshipMeeting =
      slots.has(championship.winnerRosterSlotId) &&
      slots.has(championship.loserRosterSlotId);
  }

  const homeScore = scoreValue(matchup.home);
  const awayScore = scoreValue(matchup.away);
  let winnerManagerId: string | null = null;
  if (matchup.outcomeForHome === "win") winnerManagerId = homeId;
  else if (matchup.outcomeForHome === "loss") winnerManagerId = awayId;

  let h2hSeries: MatchupDetailResponse["h2hSeries"] = null;
  if (homeId && awayId) {
    const series = computeHeadToHead(ctx.allMatchups, homeId, awayId);
    const h2h = seriesRecord(series, "regular");
    const playoff = seriesRecord(series, "playoff");
    h2hSeries = {
      managerAId: homeId,
      managerBId: awayId,
      games: h2h.games,
      winsForA: h2h.winsForA,
      winsForB: h2h.winsForB,
      ties: h2h.ties,
      playoffGames: playoff.games,
      seriesPath: `/leagues/${leagueId}/h2h?managerA=${encodeURIComponent(homeId)}&managerB=${encodeURIComponent(awayId)}`,
    };
  }

  const seasonSegment = summary.season ?? summary.leagueSeasonId;
  return {
    league: ctx.league,
    season: summary.season,
    leagueSeasonId: summary.leagueSeasonId,
    week: matchup.week,
    matchupPairId: matchup.matchupPairId,
    stage: matchup.stage,
    kind: matchup.kind,
    completed: matchup.completed,
    countsAsGame: matchup.countsAsGame,
    home: sideDto(matchup.home, ctx.membership, labelFor, summary.leagueSeasonId),
    away: sideDto(matchup.away, ctx.membership, labelFor, summary.leagueSeasonId),
    winnerManagerId,
    margin:
      homeScore != null && awayScore != null ? Math.abs(homeScore - awayScore) : null,
    playoffSignificance: {
      isPlayoff: matchup.stage === "playoffs",
      isConsolation: matchup.stage === "consolation",
      isChampionshipMeeting,
      isEliminationMeeting: matchup.stage === "playoffs",
    },
    h2hSeries,
    homePlayers: playerScores(matchup.home),
    awayPlayers: playerScores(matchup.away),
    seasonPath: `/leagues/${leagueId}/seasons/${seasonSegment}`,
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}
