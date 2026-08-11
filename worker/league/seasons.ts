import type {
  MatchupDetailResponse,
  MatchupPlayerScoreDto,
  PlayoffLeaderboardRow,
  SeasonBracketGameDto,
  SeasonBracketRoundDto,
  SeasonDetailResponse,
  SeasonListItem,
  SeasonManagerRef,
  SeasonMatchupSideDto,
  SeasonNotableDto,
  SeasonStandingRow,
  SeasonWeekGroupDto,
  SeasonWeekMatchupDto,
  SeasonsHubResponse,
} from "../../shared/api/seasons";
import type { AssembledSeasonSummary } from "../../shared/api/history";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { winningPercentage } from "../../shared/domain/stats";
import {
  computeHeadToHead,
  computeManagerCareerStats,
  computeManagerSeasonStats,
  computeNotableMatchups,
  findChampionshipGame,
} from "../analytics";
import type { SleeperClient } from "../sleeper/client";
import {
  assembleLeagueAnalyticsContext,
  type LeagueAnalyticsContext,
} from "./assembleContext";

/** Minimum countable playoff-stage games for sample disclosure. */
export const PLAYOFF_SAMPLE_MINIMUM = 3;

export class SeasonNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeasonNotFoundError";
  }
}

export class MatchupNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MatchupNotFoundError";
  }
}

type LabelFn = (managerId: string | null | undefined) => {
  displayName: string | null;
  username: string | null;
};

function labelFactory(membership: LeagueMembershipResolutionDto | null): LabelFn {
  return (managerId) => {
    if (!managerId) return { displayName: null, username: null };
    const manager = membership?.managers.find((m) => m.managerId === managerId);
    return {
      displayName: manager?.currentDisplayName ?? null,
      username: manager?.currentUsername ?? null,
    };
  };
}

function managerRef(
  managerId: string | null | undefined,
  labelFor: LabelFn,
  extras?: Partial<SeasonManagerRef>,
): SeasonManagerRef {
  const labels = labelFor(managerId);
  return {
    managerId: managerId ?? null,
    displayName: labels.displayName,
    username: labels.username,
    rosterSlotId: extras?.rosterSlotId ?? null,
    franchiseId: extras?.franchiseId ?? null,
    teamName: extras?.teamName ?? null,
  };
}

function rosterOwnerMap(
  matchups: NormalizedMatchup[],
): Map<number, { managerId: string | null; franchiseId: string | null }> {
  const map = new Map<number, { managerId: string | null; franchiseId: string | null }>();
  for (const matchup of matchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (!side || side.rosterSlotId < 0) continue;
      if (!map.has(side.rosterSlotId)) {
        map.set(side.rosterSlotId, {
          managerId: side.managerId,
          franchiseId: side.franchiseId,
        });
      }
    }
  }
  return map;
}

function teamNameFor(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  leagueSeasonId: string,
): string | null {
  if (!managerId || !membership) return null;
  const manager = membership.managers.find((m) => m.managerId === managerId);
  const snap = manager?.seasons.find((s) => s.leagueSeasonId === leagueSeasonId);
  return snap?.teamName ?? null;
}

function scoreValue(entry: NormalizedMatchup["home"]): number | null {
  if (!entry || entry.points.kind !== "value") return null;
  return entry.points.value;
}

function detailPath(
  tipLeagueId: string,
  seasonLabel: string | null,
  leagueSeasonId: string,
  week: number,
  matchupPairId: number | null,
): string {
  const segment = seasonLabel ?? leagueSeasonId;
  const base = `/leagues/${tipLeagueId}/seasons/${segment}`;
  if (matchupPairId != null) return `${base}/matchups/${week}/${matchupPairId}`;
  return `${base}?week=${week}`;
}

function resolveSeasonSummary(
  ctx: LeagueAnalyticsContext,
  seasonParam: string,
): AssembledSeasonSummary {
  const raw = seasonParam.trim();
  if (!raw) throw new SeasonNotFoundError("Season is required.");

  if (raw === "current") {
    const current =
      ctx.seasons.find((s) => s.isCurrentSeason) ??
      ctx.seasons[ctx.seasons.length - 1] ??
      null;
    if (!current) throw new SeasonNotFoundError("No seasons found for this league.");
    return current;
  }

  const bySeason = ctx.seasons.find((s) => s.season === raw);
  if (bySeason) return bySeason;
  const byId = ctx.seasons.find((s) => s.leagueSeasonId === raw);
  if (byId) return byId;
  throw new SeasonNotFoundError(`Season ${raw} was not found in this league history.`);
}

function buildChampionRefs(
  seasonMatchups: NormalizedMatchup[],
  winners: PlayoffBracketMatch[] | undefined,
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
): { champion: SeasonManagerRef | null; runnerUp: SeasonManagerRef | null } {
  if (!winners || winners.length === 0) {
    return { champion: null, runnerUp: null };
  }
  const final = findChampionshipGame(winners);
  if (!final) return { champion: null, runnerUp: null };

  const owners = rosterOwnerMap(seasonMatchups);
  const champOwner = final.winnerRosterSlotId != null
    ? owners.get(final.winnerRosterSlotId)
    : undefined;
  const runnerOwner = final.loserRosterSlotId != null
    ? owners.get(final.loserRosterSlotId)
    : undefined;

  return {
    champion:
      final.winnerRosterSlotId != null
        ? managerRef(champOwner?.managerId ?? null, labelFor, {
            rosterSlotId: final.winnerRosterSlotId,
            franchiseId: champOwner?.franchiseId ?? null,
            teamName: teamNameFor(
              membership,
              champOwner?.managerId ?? null,
              leagueSeasonId,
            ),
          })
        : null,
    runnerUp:
      final.loserRosterSlotId != null
        ? managerRef(runnerOwner?.managerId ?? null, labelFor, {
            rosterSlotId: final.loserRosterSlotId,
            franchiseId: runnerOwner?.franchiseId ?? null,
            teamName: teamNameFor(
              membership,
              runnerOwner?.managerId ?? null,
              leagueSeasonId,
            ),
          })
        : null,
  };
}

function toListItem(
  summary: AssembledSeasonSummary,
  ctx: LeagueAnalyticsContext,
  labelFor: LabelFn,
): SeasonListItem {
  const seasonMatchups = ctx.allMatchups.filter(
    (m) => m.leagueSeasonId === summary.leagueSeasonId,
  );
  const winners = ctx.winnersBracketBySeason.get(summary.leagueSeasonId);
  const { champion, runnerUp } = buildChampionRefs(
    seasonMatchups,
    winners,
    ctx.membership,
    labelFor,
    summary.leagueSeasonId,
  );

  return {
    season: summary.season,
    leagueSeasonId: summary.leagueSeasonId,
    name: summary.name,
    status: summary.status,
    isCurrentSeason: summary.isCurrentSeason,
    leagueSize: summary.totalRosters ?? summary.rosterCount,
    playoffSize: ctx.playoffTeamsBySeason.get(summary.leagueSeasonId) ?? null,
    champion,
    runnerUp,
    winnersBracketGames: summary.winnersBracketGames,
    losersBracketGames: summary.losersBracketGames,
    matchupWeekCount: summary.matchupWeekCount,
    bracketAvailable: (winners?.length ?? 0) > 0,
  };
}

function buildPlayoffLeaderboard(
  ctx: LeagueAnalyticsContext,
  labelFor: LabelFn,
): PlayoffLeaderboardRow[] {
  const managers = ctx.membership?.managers ?? [];
  const rows: PlayoffLeaderboardRow[] = [];

  for (const manager of managers) {
    const career = computeManagerCareerStats(ctx.allMatchups, manager.managerId);
    let seasonsParticipated = 0;
    let playoffAppearances = 0;
    let championships = 0;
    let runnerUpFinishes = 0;

    for (const season of ctx.seasons) {
      const seasonMatchups = ctx.allMatchups.filter(
        (m) => m.leagueSeasonId === season.leagueSeasonId,
      );
      const participated = seasonMatchups.some(
        (m) =>
          m.home?.managerId === manager.managerId ||
          m.away?.managerId === manager.managerId,
      );
      const snapshot = manager.seasons.find(
        (s) => s.leagueSeasonId === season.leagueSeasonId,
      );
      if (!participated && !snapshot) continue;
      seasonsParticipated += 1;

      const stats = computeManagerSeasonStats(seasonMatchups, manager.managerId, {
        winnersBracket: ctx.winnersBracketBySeason.get(season.leagueSeasonId),
      });
      if (stats.playoffAppearance) playoffAppearances += 1;
      if (stats.championship) championships += 1;
      if (stats.runnerUp) runnerUpFinishes += 1;
    }

    const playoffGames =
      career.playoff.wins + career.playoff.losses + career.playoff.ties;
    if (
      playoffAppearances === 0 &&
      playoffGames === 0 &&
      championships === 0 &&
      runnerUpFinishes === 0
    ) {
      continue;
    }

    rows.push({
      manager: managerRef(manager.managerId, labelFor, {
        teamName: null,
      }),
      playoffAppearances,
      playoffAppearancePercentage:
        seasonsParticipated > 0 ? playoffAppearances / seasonsParticipated : null,
      playoffGames,
      playoffWins: career.playoff.wins,
      playoffLosses: career.playoff.losses,
      playoffTies: career.playoff.ties,
      playoffWinningPercentage: winningPercentage(career.playoff),
      championships,
      runnerUpFinishes,
      sampleMet: playoffGames >= PLAYOFF_SAMPLE_MINIMUM,
    });
  }

  rows.sort(
    (a, b) =>
      b.championships - a.championships ||
      b.playoffWins - a.playoffWins ||
      (b.playoffAppearancePercentage ?? -1) - (a.playoffAppearancePercentage ?? -1) ||
      b.playoffAppearances - a.playoffAppearances ||
      (b.playoffWinningPercentage ?? -1) - (a.playoffWinningPercentage ?? -1),
  );
  return rows;
}

export async function buildSeasonsHub(
  client: SleeperClient,
  leagueId: string,
): Promise<SeasonsHubResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const labelFor = labelFactory(ctx.membership);

  return {
    league: ctx.league,
    playoffLeaderboard: buildPlayoffLeaderboard(ctx, labelFor),
    playoffSampleMinimum: PLAYOFF_SAMPLE_MINIMUM,
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

function sideDto(
  entry: NormalizedMatchup["home"],
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
): SeasonMatchupSideDto | null {
  if (!entry) return null;
  return {
    manager: managerRef(entry.managerId, labelFor, {
      rosterSlotId: entry.rosterSlotId,
      franchiseId: entry.franchiseId,
      teamName: teamNameFor(membership, entry.managerId, leagueSeasonId),
    }),
    score: scoreValue(entry),
    rosterSlotId: entry.rosterSlotId,
  };
}

function bracketGameDto(
  game: PlayoffBracketMatch,
  championship: PlayoffBracketMatch | null,
  owners: Map<number, { managerId: string | null; franchiseId: string | null }>,
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
): SeasonBracketGameDto {
  const refFor = (rosterId: number | null): SeasonManagerRef | null => {
    if (rosterId == null) return null;
    const owner = owners.get(rosterId);
    return managerRef(owner?.managerId ?? null, labelFor, {
      rosterSlotId: rosterId,
      franchiseId: owner?.franchiseId ?? null,
      teamName: teamNameFor(membership, owner?.managerId ?? null, leagueSeasonId),
    });
  };

  return {
    round: game.round,
    match: game.match,
    placement: game.placement,
    bracket: game.bracket,
    team1: refFor(game.team1RosterSlotId),
    team2: refFor(game.team2RosterSlotId),
    winner: refFor(game.winnerRosterSlotId),
    loser: refFor(game.loserRosterSlotId),
    isChampionship: championship != null && game === championship,
  };
}

function groupBracketRounds(
  games: SeasonBracketGameDto[],
  bracket: "winners" | "losers",
): SeasonBracketRoundDto[] {
  const byRound = new Map<number | "unknown", SeasonBracketGameDto[]>();
  for (const game of games.filter((g) => g.bracket === bracket)) {
    const key = game.round ?? "unknown";
    const list = byRound.get(key) ?? [];
    list.push(game);
    byRound.set(key, list);
  }

  const rounds = [...byRound.entries()].sort((a, b) => {
    if (a[0] === "unknown") return 1;
    if (b[0] === "unknown") return -1;
    return a[0] - b[0];
  });

  return rounds.map(([round, roundGames]) => ({
    round: round === "unknown" ? null : round,
    label:
      round === "unknown"
        ? `${bracket === "winners" ? "Winners" : "Losers"} (round unknown)`
        : `${bracket === "winners" ? "Winners" : "Losers"} round ${round}`,
    games: roundGames.sort((a, b) => (a.match ?? 0) - (b.match ?? 0)),
  }));
}

function weekMatchupDto(
  matchup: NormalizedMatchup,
  tipLeagueId: string,
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
): SeasonWeekMatchupDto {
  const homeScore = scoreValue(matchup.home);
  const awayScore = scoreValue(matchup.away);
  const margin =
    homeScore != null && awayScore != null ? Math.abs(homeScore - awayScore) : null;

  return {
    week: matchup.week,
    matchupPairId: matchup.matchupPairId,
    stage: matchup.stage,
    kind: matchup.kind,
    completed: matchup.completed,
    countsAsGame: matchup.countsAsGame,
    home: sideDto(matchup.home, membership, labelFor, matchup.leagueSeasonId),
    away: sideDto(matchup.away, membership, labelFor, matchup.leagueSeasonId),
    outcomeForHome: matchup.outcomeForHome,
    margin,
    detailPath: detailPath(
      tipLeagueId,
      matchup.season,
      matchup.leagueSeasonId,
      matchup.week,
      matchup.matchupPairId,
    ),
  };
}

function notablesForSeason(
  seasonMatchups: NormalizedMatchup[],
  tipLeagueId: string,
  labelFor: LabelFn,
): SeasonNotableDto[] {
  const notable = computeNotableMatchups(seasonMatchups);
  const entries: Array<{ label: string; matchup: NormalizedMatchup | null }> = [
    { label: "Closest game", matchup: notable.closestGame },
    { label: "Largest margin", matchup: notable.largestMargin },
    { label: "Highest combined", matchup: notable.highestCombinedScore },
    { label: "Highest losing score", matchup: notable.highestLosingScore },
    { label: "Lowest winning score", matchup: notable.lowestWinningScore },
  ];

  const result: SeasonNotableDto[] = [];
  for (const entry of entries) {
    const matchup = entry.matchup;
    if (!matchup?.home || !matchup.away) continue;
    const homeScore = scoreValue(matchup.home);
    const awayScore = scoreValue(matchup.away);
    if (homeScore == null || awayScore == null) continue;
    result.push({
      label: entry.label,
      week: matchup.week,
      matchupPairId: matchup.matchupPairId,
      homeLabel:
        labelFor(matchup.home.managerId).displayName ||
        labelFor(matchup.home.managerId).username ||
        `Roster ${matchup.home.rosterSlotId}`,
      awayLabel:
        labelFor(matchup.away.managerId).displayName ||
        labelFor(matchup.away.managerId).username ||
        `Roster ${matchup.away.rosterSlotId}`,
      homeScore,
      awayScore,
      detailPath: detailPath(
        tipLeagueId,
        matchup.season,
        matchup.leagueSeasonId,
        matchup.week,
        matchup.matchupPairId,
      ),
    });
  }
  return result;
}

export async function buildSeasonDetail(
  client: SleeperClient,
  leagueId: string,
  seasonParam: string,
): Promise<SeasonDetailResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const labelFor = labelFactory(ctx.membership);
  const summary = resolveSeasonSummary(ctx, seasonParam);
  const listItem = toListItem(summary, ctx, labelFor);
  const seasonMatchups = ctx.allMatchups.filter(
    (m) => m.leagueSeasonId === summary.leagueSeasonId,
  );
  const winners = ctx.winnersBracketBySeason.get(summary.leagueSeasonId) ?? [];
  const losers = ctx.losersBracketBySeason.get(summary.leagueSeasonId) ?? [];
  const championship = findChampionshipGame(winners);
  const owners = rosterOwnerMap(seasonMatchups);

  const managerIds = new Set<string>();
  for (const matchup of seasonMatchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (side?.managerId) managerIds.add(side.managerId);
    }
  }

  const standings: SeasonStandingRow[] = [...managerIds]
    .map((managerId) => {
      const stats = computeManagerSeasonStats(seasonMatchups, managerId, {
        winnersBracket: winners,
      });
      return {
        manager: managerRef(managerId, labelFor, {
          teamName: teamNameFor(ctx.membership, managerId, summary.leagueSeasonId),
        }),
        regularSeason: stats.record,
        pointsFor: stats.pointsFor,
        pointsAgainst: stats.pointsAgainst,
        playoffAppearance: stats.playoffAppearance,
        finish: stats.finish,
        championship: stats.championship,
        runnerUp: stats.runnerUp,
      };
    })
    .sort(
      (a, b) =>
        b.regularSeason.wins - a.regularSeason.wins ||
        a.regularSeason.losses - b.regularSeason.losses ||
        b.pointsFor - a.pointsFor,
    );

  const playoffTeams = standings
    .filter((row) => row.playoffAppearance)
    .map((row) => row.manager);

  const winnersTable = winners.map((game) =>
    bracketGameDto(game, championship, owners, ctx.membership, labelFor, summary.leagueSeasonId),
  );
  const losersTable = losers.map((game) =>
    bracketGameDto(game, null, owners, ctx.membership, labelFor, summary.leagueSeasonId),
  );
  const table = [...winnersTable, ...losersTable];

  const byWeek = new Map<number, NormalizedMatchup[]>();
  for (const matchup of seasonMatchups) {
    const list = byWeek.get(matchup.week) ?? [];
    list.push(matchup);
    byWeek.set(matchup.week, list);
  }

  const weeks: SeasonWeekGroupDto[] = [...byWeek.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, matchups]) => {
      const stages = new Set(matchups.map((m) => m.stage));
      const stage =
        stages.size === 1 ? [...stages][0]! : stages.has("playoffs") ? "playoffs" : "mixed";
      return {
        week,
        stage,
        matchups: matchups
          .slice()
          .sort((a, b) => (a.matchupPairId ?? 0) - (b.matchupPairId ?? 0))
          .map((m) => weekMatchupDto(m, leagueId, ctx.membership, labelFor)),
      };
    });

  return {
    league: ctx.league,
    season: listItem,
    summary: {
      regularSeasonGames: seasonMatchups.filter(
        (m) => m.countsAsGame && m.stage === "regular",
      ).length,
      playoffGames: seasonMatchups.filter(
        (m) => m.countsAsGame && m.stage === "playoffs",
      ).length,
      consolationGames: seasonMatchups.filter(
        (m) => m.countsAsGame && m.stage === "consolation",
      ).length,
    },
    standings,
    playoffTeams,
    champion: listItem.champion,
    runnerUp: listItem.runnerUp,
    bracket: {
      available: winners.length > 0 || losers.length > 0,
      winnersRounds: groupBracketRounds(winnersTable, "winners"),
      losersRounds: groupBracketRounds(losersTable, "losers"),
      table,
    },
    weeks,
    notables: notablesForSeason(seasonMatchups, leagueId, labelFor),
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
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
    h2hSeries = {
      managerAId: homeId,
      managerBId: awayId,
      games: series.games,
      winsForA: series.winsForA,
      winsForB: series.winsForB,
      ties: series.ties,
      playoffGames: series.playoff.wins + series.playoff.losses + series.playoff.ties,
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
