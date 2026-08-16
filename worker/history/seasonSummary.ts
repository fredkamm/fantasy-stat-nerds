import type { AssembledSeasonSummary } from "../../shared/api/history";
import type { LeagueSeason } from "../../shared/domain/league";
import { readSettingsNumber } from "./bounds";
import type { SeasonGroupPayload } from "./groups";

export function toAssembledSeasonSummary(input: {
  league: LeagueSeason;
  loaded: SeasonGroupPayload;
  isTip: boolean;
  isCurrentSeason: boolean;
}): AssembledSeasonSummary {
  const { league, loaded, isTip, isCurrentSeason } = input;
  return {
    leagueSeasonId: league.leagueSeasonId,
    season: league.season,
    name: league.name,
    status: league.status,
    totalRosters: league.totalRosters,
    previousLeagueSeasonId: league.previousLeagueSeasonId,
    role: isTip ? "requested" : "historical",
    isCurrentSeason,
    groupsLoaded: loaded.groupsLoaded,
    warnings: loaded.warnings,
    memberCount: loaded.members?.length ?? null,
    rosterCount: loaded.rosters?.length ?? null,
    matchupWeekCount: loaded.matchupsByWeek
      ? Object.keys(loaded.matchupsByWeek).length
      : null,
    playoffTeams: readSettingsNumber(league.settings, "playoff_teams"),
    winnersBracketGames: loaded.winnersBracket?.length ?? null,
    losersBracketGames: loaded.losersBracket?.length ?? null,
    draftCount: loaded.drafts?.length ?? null,
    transactionRoundCount: loaded.transactionsByRound
      ? Object.keys(loaded.transactionsByRound).length
      : null,
  };
}
