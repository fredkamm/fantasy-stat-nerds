import type { RivalryMeeting, RivalryResult } from "../../shared/domain/stats";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { findChampionshipGame } from "./season";

/** Default minimum countable meetings for normal rivalry qualification. */
export const DEFAULT_MIN_RIVALRY_MEETINGS = 4;

export type RivalryLabel =
  | "Strong Rivalry"
  | "Rivalry"
  | "Competitive Series"
  | "One-Sided Series"
  | "Insufficient History";

export type RivalryScoreBreakdown = {
  competitiveness: number;
  volume: number;
  playoffPresence: number;
  playoffCompetitiveness: number;
  stakes: number;
  scoreCompetitiveness: number;
  weightedScore: number;
  qualifies: boolean;
  label: RivalryLabel;
  reasons: string[];
  config: {
    minMeetings: number;
  };
};

export type SeriesNotableMeeting = {
  season: string | null;
  week: number;
  leagueSeasonId: string;
  matchupPairId: number | null;
  managerAScore: number;
  managerBScore: number;
  margin: number;
  combined: number;
  outcomeForA: RivalryMeeting["outcomeForA"];
  stage: RivalryMeeting["stage"];
  isChampionshipMeeting: boolean;
  isEliminationMeeting: boolean;
};

export type EnrichedRivalrySeries = {
  result: RivalryResult;
  winPercentageForA: number | null;
  regularSeasonMeetings: number;
  playoffMeetings: number;
  championshipMeetings: number;
  eliminationMeetings: number;
  rivalry: RivalryScoreBreakdown;
  mostRecent: SeriesNotableMeeting | null;
  closestGame: SeriesNotableMeeting | null;
  biggestWinForA: SeriesNotableMeeting | null;
  biggestWinForB: SeriesNotableMeeting | null;
  highestCombined: SeriesNotableMeeting | null;
  annotatedMeetings: SeriesNotableMeeting[];
};

/**
 * Transparent rivalry score (0–1), documented in ANALYTICS_DEFINITIONS.md.
 *
 * weightedScore =
 *   0.28 * competitiveness +
 *   0.14 * volume +
 *   0.24 * playoffPresence +
 *   0.18 * playoffCompetitiveness +
 *   0.10 * stakes +
 *   0.06 * scoreCompetitiveness
 */
export function scoreRivalry(
  result: RivalryResult,
  options?: {
    minMeetings?: number;
    championshipMeetings?: number;
    eliminationMeetings?: number;
  },
): RivalryScoreBreakdown {
  const minMeetings = options?.minMeetings ?? DEFAULT_MIN_RIVALRY_MEETINGS;
  const games = result.games;
  const playoffGames =
    result.playoff.wins + result.playoff.losses + result.playoff.ties;
  const championshipMeetings = options?.championshipMeetings ?? 0;
  const eliminationMeetings = options?.eliminationMeetings ?? 0;

  const competitiveness =
    games > 0 ? 1 - Math.abs(result.winsForA - result.winsForB) / games : 0;

  const volume = games > 0 ? Math.min(1, games / 12) : 0;

  const playoffPresence = Math.min(1, playoffGames / 4);

  const playoffCompetitiveness =
    playoffGames >= 2
      ? 1 - Math.abs(result.playoff.wins - result.playoff.losses) / playoffGames
      : 0;

  const stakes = Math.min(
    1,
    championshipMeetings * 0.5 +
      Math.max(0, eliminationMeetings - championshipMeetings) * 0.15,
  );

  const margins = result.meetings.map((m) => Math.abs(m.managerAScore - m.managerBScore));
  const avgMargin =
    margins.length > 0 ? margins.reduce((a, b) => a + b, 0) / margins.length : 40;
  const scoreCompetitiveness = Math.max(0, 1 - Math.min(1, avgMargin / 40));

  const weightedScore =
    0.28 * competitiveness +
    0.14 * volume +
    0.24 * playoffPresence +
    0.18 * playoffCompetitiveness +
    0.1 * stakes +
    0.06 * scoreCompetitiveness;

  const playoffElevates =
    playoffGames >= 2 || championshipMeetings >= 1 || eliminationMeetings >= 2;
  const qualifies = games >= minMeetings || (playoffElevates && games >= 2);

  const reasons: string[] = [];
  if (!qualifies) {
    reasons.push(
      `Needs at least ${minMeetings} meetings (or 2+ with meaningful playoff stakes); has ${games}.`,
    );
  } else {
    reasons.push(
      `Record competitiveness ${pct(competitiveness)} (|${result.winsForA}-${result.winsForB}| gap).`,
    );
    reasons.push(`Meeting volume factor ${pct(volume)} from ${games} games.`);
    if (playoffGames > 0) {
      reasons.push(
        `Playoff presence ${pct(playoffPresence)} from ${playoffGames} playoff meeting(s).`,
      );
    } else {
      reasons.push("No playoff meetings.");
    }
    if (playoffGames >= 2) {
      reasons.push(
        `Playoff competitiveness ${pct(playoffCompetitiveness)} (${result.playoff.wins}-${result.playoff.losses}${result.playoff.ties ? `-${result.playoff.ties}` : ""}).`,
      );
    }
    if (championshipMeetings > 0 || eliminationMeetings > 0) {
      reasons.push(
        `Stakes bonus ${pct(stakes)} (${championshipMeetings} championship, ${eliminationMeetings} playoff).`,
      );
    }
    reasons.push(
      `Score closeness ${pct(scoreCompetitiveness)} (avg margin ${avgMargin.toFixed(1)}).`,
    );
  }

  const label = classifyLabel(weightedScore, qualifies, competitiveness, games);

  return {
    competitiveness,
    volume,
    playoffPresence,
    playoffCompetitiveness,
    stakes,
    scoreCompetitiveness,
    weightedScore: qualifies ? weightedScore : Math.min(weightedScore, 0.34),
    qualifies,
    label,
    reasons,
    config: { minMeetings },
  };
}

function classifyLabel(
  score: number,
  qualifies: boolean,
  competitiveness: number,
  games: number,
): RivalryLabel {
  if (!qualifies) return "Insufficient History";
  if (score >= 0.65) return "Strong Rivalry";
  if (score >= 0.5) return "Rivalry";
  if (competitiveness >= 0.75 && games >= 4) return "Competitive Series";
  if (competitiveness < 0.45) return "One-Sided Series";
  if (score >= 0.35) return "Competitive Series";
  return "One-Sided Series";
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function enrichRivalrySeries(
  result: RivalryResult,
  options?: {
    minMeetings?: number;
    winnersBracketBySeason?: Map<string, PlayoffBracketMatch[]>;
    allMatchups?: NormalizedMatchup[];
  },
): EnrichedRivalrySeries {
  const championshipPairSeasons = new Set<string>();
  if (options?.winnersBracketBySeason && options.allMatchups) {
    for (const [leagueSeasonId, bracket] of options.winnersBracketBySeason) {
      const final = findChampionshipGame(bracket);
      if (!final?.winnerRosterSlotId || !final.loserRosterSlotId) continue;
      const seasonMatchups = options.allMatchups.filter(
        (m) => m.leagueSeasonId === leagueSeasonId,
      );
      const rostersA = rosterIdsForManager(seasonMatchups, result.managerAId);
      const rostersB = rosterIdsForManager(seasonMatchups, result.managerBId);
      const finalSlots = new Set([final.winnerRosterSlotId, final.loserRosterSlotId]);
      const aIn = [...rostersA].some((id) => finalSlots.has(id));
      const bIn = [...rostersB].some((id) => finalSlots.has(id));
      if (aIn && bIn) championshipPairSeasons.add(leagueSeasonId);
    }
  }

  // Mark at most one championship meeting per season (latest playoff meeting that season).
  const champMeetingKeys = new Set<string>();
  for (const leagueSeasonId of championshipPairSeasons) {
    const playoffInSeason = result.meetings.filter(
      (m) => m.leagueSeasonId === leagueSeasonId && m.stage === "playoffs",
    );
    const last = playoffInSeason[playoffInSeason.length - 1];
    if (last) champMeetingKeys.add(meetingKey(last));
  }

  const annotatedMeetings = result.meetings.map((meeting) => {
    const margin = Math.abs(meeting.managerAScore - meeting.managerBScore);
    const combined = meeting.managerAScore + meeting.managerBScore;
    const isEliminationMeeting = meeting.stage === "playoffs";
    const isChampionshipMeeting = champMeetingKeys.has(meetingKey(meeting));
    return {
      season: meeting.season,
      week: meeting.week,
      leagueSeasonId: meeting.leagueSeasonId,
      matchupPairId: meeting.matchupPairId ?? null,
      managerAScore: meeting.managerAScore,
      managerBScore: meeting.managerBScore,
      margin,
      combined,
      outcomeForA: meeting.outcomeForA,
      stage: meeting.stage,
      isChampionshipMeeting,
      isEliminationMeeting,
    };
  });

  const championshipMeetings = annotatedMeetings.filter((m) => m.isChampionshipMeeting).length;
  const eliminationMeetings = annotatedMeetings.filter((m) => m.isEliminationMeeting).length;
  const playoffMeetings = annotatedMeetings.filter(
    (m) => m.stage === "playoffs" || m.stage === "consolation",
  ).length;
  const regularSeasonMeetings = annotatedMeetings.filter((m) => m.stage === "regular").length;

  const rivalry = scoreRivalry(result, {
    minMeetings: options?.minMeetings,
    championshipMeetings,
    eliminationMeetings,
  });

  return {
    result,
    winPercentageForA:
      result.games > 0
        ? (result.winsForA + 0.5 * result.ties) / result.games
        : null,
    regularSeasonMeetings,
    playoffMeetings,
    championshipMeetings,
    eliminationMeetings,
    rivalry,
    mostRecent: annotatedMeetings.length
      ? annotatedMeetings[annotatedMeetings.length - 1]!
      : null,
    closestGame: pickClosest(annotatedMeetings),
    biggestWinForA: pickBiggestWin(annotatedMeetings, "A"),
    biggestWinForB: pickBiggestWin(annotatedMeetings, "B"),
    highestCombined: pickHighestCombined(annotatedMeetings),
    annotatedMeetings,
  };
}

function meetingKey(meeting: RivalryMeeting): string {
  return `${meeting.leagueSeasonId}:${meeting.week}:${meeting.season ?? ""}`;
}

function rosterIdsForManager(matchups: NormalizedMatchup[], managerId: string): Set<number> {
  const ids = new Set<number>();
  for (const matchup of matchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (side?.managerId === managerId) ids.add(side.rosterSlotId);
    }
  }
  return ids;
}

function pickClosest(meetings: SeriesNotableMeeting[]): SeriesNotableMeeting | null {
  if (meetings.length === 0) return null;
  return [...meetings].sort((a, b) => a.margin - b.margin || b.combined - a.combined)[0]!;
}

function pickBiggestWin(
  meetings: SeriesNotableMeeting[],
  side: "A" | "B",
): SeriesNotableMeeting | null {
  const wins = meetings.filter((m) =>
    side === "A" ? m.outcomeForA === "win" : m.outcomeForA === "loss",
  );
  if (wins.length === 0) return null;
  return [...wins].sort((a, b) => b.margin - a.margin)[0]!;
}

function pickHighestCombined(meetings: SeriesNotableMeeting[]): SeriesNotableMeeting | null {
  if (meetings.length === 0) return null;
  return [...meetings].sort((a, b) => b.combined - a.combined)[0]!;
}
