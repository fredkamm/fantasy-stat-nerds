import type {
  SeasonBracketGameDto,
  SeasonBracketRoundDto,
  SeasonManagerRef,
} from "../../shared/api/seasons";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { NormalizedMatchup, PlayoffBracketMatch } from "../../shared/domain/matchup";
import { findChampionshipGame } from "../analytics";
import { bracketMatchKey, championshipPathMatchKeys } from "../normalize/bracketPath";
import { type LabelFn, seasonManagerRef, teamNameFor } from "./managerLabels";
import { rosterOwnerMap, scoreValue, type RosterOwners } from "./seasonScores";

function playoffMatchupForGame(
  game: PlayoffBracketMatch,
  matchups: NormalizedMatchup[],
): NormalizedMatchup | null {
  const t1 = game.team1RosterSlotId;
  const t2 = game.team2RosterSlotId;
  if (t1 == null || t2 == null) return null;
  const hits = matchups.filter((matchup) => {
    if (matchup.stage !== "playoffs" || matchup.kind !== "two_team") return false;
    const ids = [matchup.home?.rosterSlotId, matchup.away?.rosterSlotId];
    return ids.includes(t1) && ids.includes(t2);
  });
  return hits.find((matchup) => matchup.completed) ?? hits[0] ?? null;
}

function rosterScore(
  matchup: NormalizedMatchup | null,
  rosterId: number | null,
): number | null {
  if (!matchup || rosterId == null) return null;
  for (const side of [matchup.home, matchup.away]) {
    if (side?.rosterSlotId === rosterId) return scoreValue(side);
  }
  return null;
}

function championshipPathGames(winners: PlayoffBracketMatch[]): PlayoffBracketMatch[] {
  const keys = championshipPathMatchKeys(winners);
  return winners.filter((game) => {
    if (game.placement != null && game.placement !== 1) return false;
    const key = bracketMatchKey(game);
    return key != null && keys.has(key);
  });
}

function bracketGameDto(
  game: PlayoffBracketMatch,
  championship: PlayoffBracketMatch | null,
  owners: RosterOwners,
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
  matchups: NormalizedMatchup[],
): SeasonBracketGameDto {
  const refFor = (rosterId: number | null): SeasonManagerRef | null => {
    if (rosterId == null) return null;
    const owner = owners.get(rosterId);
    return seasonManagerRef(owner?.managerId ?? null, labelFor, {
      rosterSlotId: rosterId,
      franchiseId: owner?.franchiseId ?? null,
      teamName: teamNameFor(membership, owner?.managerId ?? null, leagueSeasonId),
    });
  };
  const scored = playoffMatchupForGame(game, matchups);

  return {
    round: game.round,
    match: game.match,
    placement: game.placement,
    bracket: game.bracket,
    team1: refFor(game.team1RosterSlotId),
    team2: refFor(game.team2RosterSlotId),
    team1Score: rosterScore(scored, game.team1RosterSlotId),
    team2Score: rosterScore(scored, game.team2RosterSlotId),
    winner: refFor(game.winnerRosterSlotId),
    loser: refFor(game.loserRosterSlotId),
    isChampionship: championship != null && game === championship,
  };
}

function feedPosition(
  game: PlayoffBracketMatch,
  previous: PlayoffBracketMatch[],
): number {
  const feeds = [game.team1FromWinnerMatch, game.team2FromWinnerMatch];
  const indexes = feeds
    .map((match) => previous.findIndex((prior) => prior.match === match))
    .filter((index) => index >= 0);
  if (indexes.length > 0) return Math.min(...indexes);
  return game.match ?? 999;
}

export function buildChampionRefs(
  seasonMatchups: NormalizedMatchup[],
  winners: PlayoffBracketMatch[],
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
): { champion: SeasonManagerRef | null; runnerUp: SeasonManagerRef | null } {
  if (winners.length === 0) return { champion: null, runnerUp: null };
  const final = findChampionshipGame(winners);
  if (!final) return { champion: null, runnerUp: null };

  const owners = rosterOwnerMap(seasonMatchups);
  const champOwner =
    final.winnerRosterSlotId != null ? owners.get(final.winnerRosterSlotId) : undefined;
  const runnerOwner =
    final.loserRosterSlotId != null ? owners.get(final.loserRosterSlotId) : undefined;

  return {
    champion:
      final.winnerRosterSlotId != null
        ? seasonManagerRef(champOwner?.managerId ?? null, labelFor, {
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
        ? seasonManagerRef(runnerOwner?.managerId ?? null, labelFor, {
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

export function buildWinnersRounds(
  winners: PlayoffBracketMatch[],
  championship: PlayoffBracketMatch | null,
  owners: RosterOwners,
  membership: LeagueMembershipResolutionDto | null,
  labelFor: LabelFn,
  leagueSeasonId: string,
  matchups: NormalizedMatchup[],
): SeasonBracketRoundDto[] {
  const path = championshipPathGames(winners);
  const byRound = new Map<number | "unknown", PlayoffBracketMatch[]>();
  for (const game of path) {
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

  let previous: PlayoffBracketMatch[] = [];
  return rounds.map(([round, roundGames]) => {
    const ordered = [...roundGames].sort(
      (a, b) => feedPosition(a, previous) - feedPosition(b, previous),
    );
    previous = ordered;
    return {
      round: round === "unknown" ? null : round,
      label: round === "unknown" ? "Playoffs" : `Round ${round}`,
      games: ordered.map((game) =>
        bracketGameDto(
          game,
          championship,
          owners,
          membership,
          labelFor,
          leagueSeasonId,
          matchups,
        ),
      ),
    };
  });
}
