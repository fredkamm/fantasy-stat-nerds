import { available } from "../../shared/domain/availability";
import type { RivalryMeeting, RivalryResult } from "../../shared/domain/stats";
import { emptyRecord } from "../../shared/domain/stats";
import type { ManagerId } from "../../shared/domain/ids";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import { applyOutcome } from "./manager";
import { iterCountableSides } from "./sides";

function countsInHeadToHead(stage: NormalizedMatchup["stage"]): boolean {
  return stage === "regular" || stage === "playoffs";
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Head-to-head between two managers. Only games where both sides have managerIds.
 */
export function computeHeadToHead(
  matchups: NormalizedMatchup[],
  managerAId: ManagerId,
  managerBId: ManagerId,
): RivalryResult {
  const meetings: RivalryMeeting[] = [];
  const regularSeason = emptyRecord();
  const playoff = emptyRecord();
  let pointsForA = 0;
  let pointsForB = 0;
  const outcomesForA: Array<"win" | "loss" | "tie"> = [];

  const seen = new Set<string>();

  for (const side of iterCountableSides(matchups)) {
    if (side.entry.managerId !== managerAId) continue;
    if (side.opponent.managerId !== managerBId) continue;
    if (!countsInHeadToHead(side.stage)) continue;

    const dedupe = `${side.matchup.leagueSeasonId}:${side.matchup.week}:${side.matchup.matchupPairId}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);

    meetings.push({
      season: side.matchup.season,
      week: side.matchup.week,
      stage: side.stage,
      leagueSeasonId: side.matchup.leagueSeasonId,
      matchupPairId: side.matchup.matchupPairId,
      managerAScore: side.score,
      managerBScore: side.opponentScore,
      outcomeForA: side.outcome,
    });

    pointsForA += side.score;
    pointsForB += side.opponentScore;
    outcomesForA.push(side.outcome);

    if (side.stage === "playoffs") {
      applyOutcome(side.outcome, playoff);
    } else if (side.stage === "regular") {
      applyOutcome(side.outcome, regularSeason);
    }
  }

  meetings.sort((a, b) => {
    const seasonCmp = (a.season ?? "").localeCompare(b.season ?? "");
    if (seasonCmp !== 0) return seasonCmp;
    return a.week - b.week;
  });

  const winsForA = outcomesForA.filter((o) => o === "win").length;
  const winsForB = outcomesForA.filter((o) => o === "loss").length;
  const ties = outcomesForA.filter((o) => o === "tie").length;
  const games = meetings.length;

  return {
    managerAId,
    managerBId,
    games,
    winsForA,
    winsForB,
    ties,
    regularSeason,
    playoff,
    pointsForA,
    pointsForB,
    pointDifferentialForA: pointsForA - pointsForB,
    averageScoreForA: games > 0 ? pointsForA / games : null,
    averageScoreForB: games > 0 ? pointsForB / games : null,
    averageMarginForA: games > 0 ? (pointsForA - pointsForB) / games : null,
    currentStreakForA: currentStreak(outcomesForA),
    longestWinStreakForA: longestWinStreak(outcomesForA),
    longestWinStreakForB: longestWinStreak(outcomesForA.map(invert)),
    meetings,
    availability: available(),
  };
}

export function computeAllHeadToHeads(matchups: NormalizedMatchup[]): RivalryResult[] {
  const pairs = new Set<string>();
  for (const side of iterCountableSides(matchups)) {
    const a = side.entry.managerId;
    const b = side.opponent.managerId;
    if (!a || !b || a === b) continue;
    if (!countsInHeadToHead(side.stage)) continue;
    pairs.add(pairKey(a, b));
  }

  return [...pairs].map((key) => {
    const [a, b] = key.split("::") as [string, string];
    return computeHeadToHead(matchups, a, b);
  });
}

export type SeriesSplit = "regular" | "playoff";

/** Record from manager A’s point of view for a split. */
export function seriesRecord(
  result: RivalryResult,
  split: SeriesSplit,
): { winsForA: number; winsForB: number; ties: number; games: number } {
  const rec = split === "playoff" ? result.playoff : result.regularSeason;
  return {
    winsForA: rec.wins,
    winsForB: rec.losses,
    ties: rec.ties,
    games: rec.wins + rec.losses + rec.ties,
  };
}

export function regularSeasonOutcomes(
  result: RivalryResult,
): Array<"win" | "loss" | "tie"> {
  return result.meetings
    .filter((meeting) => meeting.stage === "regular")
    .map((meeting) => meeting.outcomeForA);
}

/** Flip a pair so `managerId` is always the left side. */
export function orientSeriesTo(
  result: RivalryResult,
  managerId: string,
  split: SeriesSplit,
): { opponentId: string; wins: number; losses: number; ties: number; games: number } {
  const rec = seriesRecord(result, split);
  const aIsSelf = result.managerAId === managerId;
  return {
    opponentId: aIsSelf ? result.managerBId : result.managerAId,
    wins: aIsSelf ? rec.winsForA : rec.winsForB,
    losses: aIsSelf ? rec.winsForB : rec.winsForA,
    ties: rec.ties,
    games: rec.games,
  };
}

function invert(outcome: "win" | "loss" | "tie"): "win" | "loss" | "tie" {
  if (outcome === "win") return "loss";
  if (outcome === "loss") return "win";
  return "tie";
}

export function currentStreak(
  outcomesChronological: Array<"win" | "loss" | "tie">,
): string | null {
  if (outcomesChronological.length === 0) return null;
  const last = outcomesChronological[outcomesChronological.length - 1]!;
  let count = 0;
  for (let i = outcomesChronological.length - 1; i >= 0; i -= 1) {
    if (outcomesChronological[i] !== last) break;
    count += 1;
  }
  const letter = last === "win" ? "W" : last === "loss" ? "L" : "T";
  return `${letter}${count}`;
}

export function longestWinStreak(
  outcomesChronological: Array<"win" | "loss" | "tie">,
): number {
  let best = 0;
  let run = 0;
  for (const outcome of outcomesChronological) {
    if (outcome === "win") {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return best;
}
