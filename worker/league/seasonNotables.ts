import type { SeasonNotableDto, SeasonStandingRow } from "../../shared/api/seasons";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import {
  computeHighestWeekScore,
  computeNotableMatchups,
  computeTopScorerInWeekRange,
  FIRST_HALF_END_WEEK,
  FIRST_HALF_START_WEEK,
  secondHalfEndWeek,
  SECOND_HALF_START_WEEK,
  type WeekRangeTopScorer,
} from "../analytics";
import type { LabelFn } from "./managerLabels";
import { scoreMargin, scoreValue, seasonMatchupPath } from "./seasonScores";

function managerText(
  managerId: string | null,
  rosterSlotId: number | null,
  labelFor: LabelFn,
): string {
  const label = labelFor(managerId);
  return (
    label.displayName ||
    label.username ||
    (rosterSlotId != null ? `Roster ${rosterSlotId}` : "Unknown")
  );
}

function managerPath(tipLeagueId: string, managerId: string | null): string | null {
  return managerId ? `/leagues/${tipLeagueId}/managers/${managerId}` : null;
}

function pushNotable(result: SeasonNotableDto[], item: SeasonNotableDto | null) {
  if (item) result.push(item);
}

function halfScorerNotable(
  id: string,
  label: string,
  scorer: WeekRangeTopScorer | null,
  tipLeagueId: string,
  labelFor: LabelFn,
): SeasonNotableDto | null {
  if (!scorer) return null;
  return {
    id,
    label,
    highlight: scorer.points,
    managerLabel: managerText(scorer.managerId, scorer.rosterSlotId, labelFor),
    managerId: scorer.managerId,
    detail: `Weeks ${scorer.fromWeek}-${scorer.toWeek} points for`,
    detailPath: managerPath(tipLeagueId, scorer.managerId),
  };
}

function notableFromMatchup(
  id: string,
  label: string,
  matchup: NormalizedMatchup,
  highlight: number,
  managerId: string | null,
  rosterSlotId: number | null,
  tipLeagueId: string,
  labelFor: LabelFn,
): SeasonNotableDto | null {
  if (!matchup.home || !matchup.away) return null;
  const homeScore = scoreValue(matchup.home);
  const awayScore = scoreValue(matchup.away);
  if (homeScore == null || awayScore == null) return null;
  const home = managerText(matchup.home.managerId, matchup.home.rosterSlotId, labelFor);
  const away = managerText(matchup.away.managerId, matchup.away.rosterSlotId, labelFor);
  return {
    id,
    label,
    highlight,
    managerLabel: managerText(managerId, rosterSlotId, labelFor),
    managerId,
    detail: `Week ${matchup.week} · ${home} ${homeScore.toFixed(1)} – ${awayScore.toFixed(1)} ${away}`,
    detailPath: seasonMatchupPath(
      tipLeagueId,
      matchup.season,
      matchup.leagueSeasonId,
      matchup.week,
      matchup.matchupPairId,
    ),
  };
}

function winningSide(matchup: NormalizedMatchup): {
  managerId: string | null;
  rosterSlotId: number | null;
  score: number;
} | null {
  const homeScore = scoreValue(matchup.home);
  const awayScore = scoreValue(matchup.away);
  if (homeScore == null || awayScore == null || !matchup.home || !matchup.away)
    return null;
  if (homeScore >= awayScore) {
    return {
      managerId: matchup.home.managerId,
      rosterSlotId: matchup.home.rosterSlotId,
      score: homeScore,
    };
  }
  return {
    managerId: matchup.away.managerId,
    rosterSlotId: matchup.away.rosterSlotId,
    score: awayScore,
  };
}

export function notablesForSeason(
  seasonMatchups: NormalizedMatchup[],
  tipLeagueId: string,
  labelFor: LabelFn,
  standings: SeasonStandingRow[],
  playoffWeekStart: number | null,
): SeasonNotableDto[] {
  const result: SeasonNotableDto[] = [];
  const topScorer = [...standings].sort((a, b) => b.pointsFor - a.pointsFor)[0];
  if (topScorer && topScorer.pointsFor > 0) {
    result.push({
      id: "highest-scorer",
      label: "Highest scorer",
      highlight: topScorer.pointsFor,
      managerLabel: managerText(
        topScorer.manager.managerId,
        topScorer.manager.rosterSlotId,
        labelFor,
      ),
      managerId: topScorer.manager.managerId,
      detail: "Season points for",
      detailPath: managerPath(tipLeagueId, topScorer.manager.managerId),
    });
  }

  pushNotable(
    result,
    halfScorerNotable(
      "top-first-half-scorer",
      "Highest 1st half scorer",
      computeTopScorerInWeekRange(
        seasonMatchups,
        FIRST_HALF_START_WEEK,
        FIRST_HALF_END_WEEK,
      ),
      tipLeagueId,
      labelFor,
    ),
  );

  const secondHalfEnd = secondHalfEndWeek(seasonMatchups, playoffWeekStart);
  pushNotable(
    result,
    halfScorerNotable(
      "top-second-half-scorer",
      "Highest 2nd half scorer",
      secondHalfEnd != null
        ? computeTopScorerInWeekRange(
            seasonMatchups,
            SECOND_HALF_START_WEEK,
            secondHalfEnd,
          )
        : null,
      tipLeagueId,
      labelFor,
    ),
  );

  const weekBest = computeHighestWeekScore(seasonMatchups);
  if (weekBest) {
    const matchup = weekBest.matchup;
    const isHome = matchup.home?.managerId === weekBest.managerId;
    const opponent = isHome ? matchup.away : matchup.home;
    const opponentLabel = opponent
      ? managerText(opponent.managerId, opponent.rosterSlotId, labelFor)
      : "Bye";
    result.push({
      id: "highest-week",
      label: "Highest week",
      highlight: weekBest.score,
      managerLabel: managerText(
        weekBest.managerId,
        isHome
          ? (matchup.home?.rosterSlotId ?? null)
          : (matchup.away?.rosterSlotId ?? null),
        labelFor,
      ),
      managerId: weekBest.managerId,
      detail: `Week ${weekBest.week} vs ${opponentLabel}`,
      detailPath: seasonMatchupPath(
        tipLeagueId,
        matchup.season,
        matchup.leagueSeasonId,
        matchup.week,
        matchup.matchupPairId,
      ),
    });
  }

  const notable = computeNotableMatchups(seasonMatchups);
  const games: Array<{
    id: string;
    label: string;
    matchup: NormalizedMatchup | null;
    highlight: (matchup: NormalizedMatchup) => number | null;
    protagonist: (matchup: NormalizedMatchup) => {
      managerId: string | null;
      rosterSlotId: number | null;
    } | null;
  }> = [
    {
      id: "closest",
      label: "Closest game",
      matchup: notable.closestGame,
      highlight: scoreMargin,
      protagonist: (matchup) =>
        matchup.home
          ? { managerId: matchup.home.managerId, rosterSlotId: matchup.home.rosterSlotId }
          : null,
    },
    {
      id: "largest-margin",
      label: "Largest margin",
      matchup: notable.largestMargin,
      highlight: scoreMargin,
      protagonist: (matchup) => winningSide(matchup),
    },
    {
      id: "highest-winning",
      label: "Highest winning score",
      matchup: notable.highestWinningScore,
      highlight: (matchup) => winningSide(matchup)?.score ?? null,
      protagonist: (matchup) => winningSide(matchup),
    },
    {
      id: "lowest-winning",
      label: "Lowest winning score",
      matchup: notable.lowestWinningScore,
      highlight: (matchup) => winningSide(matchup)?.score ?? null,
      protagonist: (matchup) => winningSide(matchup),
    },
  ];

  for (const entry of games) {
    if (!entry.matchup) continue;
    const highlight = entry.highlight(entry.matchup);
    const who = entry.protagonist(entry.matchup);
    if (highlight == null || !who) continue;
    const tile = notableFromMatchup(
      entry.id,
      entry.label,
      entry.matchup,
      highlight,
      who.managerId,
      who.rosterSlotId,
      tipLeagueId,
      labelFor,
    );
    if (tile) result.push(tile);
  }
  return result;
}
