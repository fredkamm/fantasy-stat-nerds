import type {
  H2hBoardResponse,
  H2hBoardRow,
  H2hBoardSort,
  H2hCompareResponse,
  H2hManagerOption,
  H2hMeetingDto,
  H2hSeriesResponse,
  RivalryScoreDto,
} from "../../shared/api/h2h";
import {
  computeAllHeadToHeads,
  computeHeadToHead,
  computeLeagueManagerSheets,
  currentStreak,
  longestWinStreak,
  regularSeasonOutcomes,
  seriesRecord,
} from "../analytics";
import {
  enrichRivalrySeries,
  type RivalryScoreBreakdown,
  type SeriesNotableMeeting,
} from "../analytics/rivalry";
import type { SleeperClient } from "../sleeper/client";
import { assembleLeagueAnalyticsContext } from "./assembleContext";
import { leagueSheetInputFrom } from "./sheetInput";
import { winningPercentage } from "../../shared/domain/stats";

export class H2hManagerMissingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "H2hManagerMissingError";
  }
}

function toOption(
  membership: NonNullable<
    Awaited<ReturnType<typeof assembleLeagueAnalyticsContext>>["membership"]
  >["managers"][number],
): H2hManagerOption {
  return {
    managerId: membership.managerId,
    displayName: membership.currentDisplayName,
    username: membership.currentUsername,
    membershipStatus: membership.membershipStatus,
  };
}

function scoreDto(rivalry: RivalryScoreBreakdown): RivalryScoreDto {
  return {
    competitiveness: rivalry.competitiveness,
    volume: rivalry.volume,
    playoffPresence: rivalry.playoffPresence,
    playoffCompetitiveness: rivalry.playoffCompetitiveness,
    stakes: rivalry.stakes,
    scoreCompetitiveness: rivalry.scoreCompetitiveness,
    weightedScore: rivalry.weightedScore,
    qualifies: rivalry.qualifies,
    label: rivalry.label,
    reasons: rivalry.reasons,
    minMeetings: rivalry.config.minMeetings,
  };
}

function meetingDto(meeting: SeriesNotableMeeting, leagueId: string): H2hMeetingDto {
  const seasonSegment = meeting.season ?? meeting.leagueSeasonId;
  const seasonPath = `/leagues/${leagueId}/seasons/${seasonSegment}`;
  const evidencePath =
    meeting.matchupPairId != null
      ? `${seasonPath}/matchups/${meeting.week}/${meeting.matchupPairId}`
      : `${seasonPath}?week=${meeting.week}`;
  return {
    season: meeting.season,
    week: meeting.week,
    leagueSeasonId: meeting.leagueSeasonId,
    matchupPairId: meeting.matchupPairId,
    stage: meeting.stage,
    managerAScore: meeting.managerAScore,
    managerBScore: meeting.managerBScore,
    outcomeForA: meeting.outcomeForA,
    margin: meeting.margin,
    combined: meeting.combined,
    isChampionshipMeeting: meeting.isChampionshipMeeting,
    isEliminationMeeting: meeting.isEliminationMeeting,
    evidencePath,
  };
}

export async function buildH2hSeries(
  client: SleeperClient,
  leagueId: string,
  managerAId: string,
  managerBId: string,
): Promise<H2hSeriesResponse> {
  if (managerAId === managerBId) {
    throw new H2hManagerMissingError("Select two different managers.");
  }

  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const managers = ctx.membership?.managers ?? [];
  const managerA = managers.find((m) => m.managerId === managerAId);
  const managerB = managers.find((m) => m.managerId === managerBId);
  if (!managerA || !managerB) {
    throw new H2hManagerMissingError(
      "One or both managers were not found in this league history.",
    );
  }

  const raw = computeHeadToHead(ctx.allMatchups, managerAId, managerBId);
  const enriched = enrichRivalrySeries(raw, {
    winnersBracketBySeason: ctx.winnersBracketBySeason,
    allMatchups: ctx.allMatchups,
  });
  const h2hOutcomes = regularSeasonOutcomes(enriched.result);
  const rec = seriesRecord(enriched.result, "regular");

  return {
    league: ctx.league,
    managerA: toOption(managerA),
    managerB: toOption(managerB),
    overall: {
      meetings: enriched.result.games,
      winsForA: enriched.result.winsForA,
      winsForB: enriched.result.winsForB,
      ties: enriched.result.ties,
      winPercentageForA: enriched.winPercentageForA,
      pointsForA: enriched.result.pointsForA,
      pointsForB: enriched.result.pointsForB,
      pointDifferentialForA: enriched.result.pointDifferentialForA,
    },
    regularSeason: {
      record: enriched.result.regularSeason,
      meetings: rec.games,
    },
    playoffs: {
      record: enriched.result.playoff,
      meetings: enriched.playoffMeetings,
      championshipMeetings: enriched.championshipMeetings,
      eliminationMeetings: enriched.eliminationMeetings,
    },
    series: {
      currentStreakForA: currentStreak(h2hOutcomes),
      longestWinStreakForA: longestWinStreak(h2hOutcomes),
      longestWinStreakForB: longestWinStreak(h2hOutcomes.map(invertOutcome)),
      mostRecent: enriched.mostRecent
        ? meetingDto(enriched.mostRecent, leagueId)
        : null,
      closestGame: enriched.closestGame
        ? meetingDto(enriched.closestGame, leagueId)
        : null,
      biggestWinForA: enriched.biggestWinForA
        ? meetingDto(enriched.biggestWinForA, leagueId)
        : null,
      biggestWinForB: enriched.biggestWinForB
        ? meetingDto(enriched.biggestWinForB, leagueId)
        : null,
      highestCombined: enriched.highestCombined
        ? meetingDto(enriched.highestCombined, leagueId)
        : null,
    },
    rivalry: scoreDto(enriched.rivalry),
    meetings: enriched.annotatedMeetings.map((m) => meetingDto(m, leagueId)),
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

export async function buildH2hBoard(
  client: SleeperClient,
  leagueId: string,
  focusManagerId: string,
  sort: H2hBoardSort = "strongest_rivalry",
): Promise<H2hBoardResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const managers = ctx.membership?.managers ?? [];
  const focus = managers.find((m) => m.managerId === focusManagerId);
  if (!focus) {
    throw new H2hManagerMissingError("Focus manager was not found in this league history.");
  }

  const all = computeAllHeadToHeads(ctx.allMatchups);
  const rows: H2hBoardRow[] = [];

  for (const pair of all) {
    const focusIsA = pair.managerAId === focusManagerId;
    const focusIsB = pair.managerBId === focusManagerId;
    if (!focusIsA && !focusIsB) continue;

    const oriented = focusIsA
      ? pair
      : computeHeadToHead(ctx.allMatchups, focusManagerId, pair.managerAId);

    const opponentId = focusIsA ? pair.managerBId : pair.managerAId;
    const opponent = managers.find((m) => m.managerId === opponentId);
    if (!opponent) continue;

    const enriched = enrichRivalrySeries(oriented, {
      winnersBracketBySeason: ctx.winnersBracketBySeason,
      allMatchups: ctx.allMatchups,
    });

    const rec = seriesRecord(enriched.result, "regular");
    rows.push({
      opponent: toOption(opponent),
      meetings: rec.games,
      wins: rec.winsForA,
      losses: rec.winsForB,
      ties: rec.ties,
      playoffMeetings: enriched.playoffMeetings,
      playoffRecord: enriched.result.playoff,
      currentStreak: currentStreak(regularSeasonOutcomes(enriched.result)),
      rivalry: scoreDto(enriched.rivalry),
    });
  }

  sortBoardRows(rows, sort);

  return {
    league: ctx.league,
    focus: toOption(focus),
    sort,
    rows,
    managers: managers.map(toOption),
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}

function sortBoardRows(rows: H2hBoardRow[], sort: H2hBoardSort): void {
  rows.sort((a, b) => {
    switch (sort) {
      case "closest_record":
        return (
          Math.abs(a.wins - a.losses) - Math.abs(b.wins - b.losses) ||
          b.meetings - a.meetings
        );
      case "most_meetings":
        return b.meetings - a.meetings || b.rivalry.weightedScore - a.rivalry.weightedScore;
      case "most_playoff_meetings":
        return (
          b.playoffMeetings - a.playoffMeetings ||
          b.rivalry.weightedScore - a.rivalry.weightedScore
        );
      case "largest_advantage":
        return b.wins - b.losses - (a.wins - a.losses) || b.meetings - a.meetings;
      case "strongest_rivalry":
      default:
        return (
          Number(b.rivalry.qualifies) - Number(a.rivalry.qualifies) ||
          b.rivalry.weightedScore - a.rivalry.weightedScore ||
          b.meetings - a.meetings
        );
    }
  });
}

function invertOutcome(outcome: "win" | "loss" | "tie"): "win" | "loss" | "tie" {
  if (outcome === "win") return "loss";
  if (outcome === "loss") return "win";
  return "tie";
}

export async function buildH2hCompare(
  client: SleeperClient,
  leagueId: string,
  managerIds: string[],
): Promise<H2hCompareResponse> {
  const unique = [...new Set(managerIds.filter(Boolean))].slice(0, 4);
  if (unique.length < 2) {
    throw new H2hManagerMissingError("Select at least two managers to compare.");
  }

  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const managers = ctx.membership?.managers ?? [];
  const sheets = computeLeagueManagerSheets(leagueSheetInputFrom(ctx));

  const stats = unique.map((managerId) => {
    const manager = managers.find((m) => m.managerId === managerId);
    if (!manager) {
      throw new H2hManagerMissingError(`Manager ${managerId} not found in this league history.`);
    }
    const sheet = sheets.get(managerId);
    const h2h = sheet?.h2h ?? { wins: 0, losses: 0, ties: 0 };
    const games = h2h.wins + h2h.losses + h2h.ties;
    return {
      manager: toOption(manager),
      games,
      wins: h2h.wins,
      losses: h2h.losses,
      ties: h2h.ties,
      winningPercentage: sheet ? winningPercentage(h2h) : null,
      pointsFor: sheet?.career.regularSeasonPointsFor ?? 0,
      pointsPerGame: sheet?.career.pointsPerGame ?? null,
      championships: sheet?.championships ?? 0,
    };
  });

  return {
    league: ctx.league,
    managers: stats,
    warnings: ctx.warnings,
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}
