import type { SeasonStandingRow } from "../../shared/api/seasons";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { computeManagerSeasonStats, computeMedianWins } from "../analytics";
import { combineRecords } from "../../shared/domain/stats";
import type { LeagueAnalyticsContext } from "./assembleContext";
import { type LabelFn, seasonManagerRef, teamNameFor } from "./managerLabels";

export function buildSeasonStandings(
  ctx: LeagueAnalyticsContext,
  seasonMatchups: NormalizedMatchup[],
  winners: PlayoffBracketMatch[],
  leagueSeasonId: string,
  labelFor: LabelFn,
): SeasonStandingRow[] {
  const managerIds = new Set<string>();
  for (const matchup of seasonMatchups) {
    for (const side of [matchup.home, matchup.away]) {
      if (side?.managerId) managerIds.add(side.managerId);
    }
  }
  for (const roster of ctx.rostersBySeason.get(leagueSeasonId) ?? []) {
    if (roster.managerId) managerIds.add(roster.managerId);
  }

  const medianOn = ctx.leagueAverageMatchBySeason.get(leagueSeasonId) === true;
  const median = medianOn
    ? computeMedianWins(seasonMatchups, ctx.leagueAverageMatchBySeason)
    : null;

  return [...managerIds]
    .map((managerId) => {
      const stats = computeManagerSeasonStats(seasonMatchups, managerId, {
        winnersBracket: winners,
      });
      const medianRecord = median
        ? {
            wins: median.wins[managerId] ?? 0,
            losses: median.losses[managerId] ?? 0,
            ties: median.ties[managerId] ?? 0,
          }
        : null;
      const overallRecord = medianRecord
        ? combineRecords(stats.record, medianRecord)
        : stats.record;
      return {
        manager: seasonManagerRef(managerId, labelFor, {
          teamName: teamNameFor(ctx.membership, managerId, leagueSeasonId),
        }),
        regularSeason: stats.record,
        medianRecord,
        overallRecord,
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
        b.overallRecord.wins - a.overallRecord.wins ||
        a.overallRecord.losses - b.overallRecord.losses ||
        b.pointsFor - a.pointsFor,
    );
}
