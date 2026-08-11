import type { PlayoffBracketMatch } from "../../shared/domain/matchup";

/**
 * True championship game only.
 * Prefer Sleeper `p === 1`. Never treat 3rd/5th-place (or toilet-bowl) games as titles.
 */
export function findChampionshipGame(
  winners: PlayoffBracketMatch[],
): PlayoffBracketMatch | null {
  if (winners.length === 0) return null;

  const byPlacement = winners.filter((game) => game.placement === 1);
  if (byPlacement.length === 1) return byPlacement[0]!;
  if (byPlacement.length > 1) {
    const completed = byPlacement.filter((game) => game.winnerRosterSlotId != null);
    if (completed.length === 1) return completed[0]!;
    return null;
  }

  const rounds = winners
    .map((game) => game.round)
    .filter((round): round is number => typeof round === "number");
  if (rounds.length === 0) return null;
  const maxRound = Math.max(...rounds);
  const finalRound = winners.filter((game) => game.round === maxRound);
  if (finalRound.length === 1) return finalRound[0]!;

  return null;
}

export function bracketMatchKey(game: PlayoffBracketMatch): string | null {
  if (game.match != null) return `m:${game.match}`;
  return null;
}

/**
 * Match keys on the championship path (path to `p === 1`).
 *
 * Sleeper's winners_bracket also embeds loser-bracket-style games between already
 * eliminated playoff teams (often with `p` still null until the final placement
 * round). Those must NOT count as playoffs.
 */
export function championshipPathMatchKeys(winners: PlayoffBracketMatch[]): Set<string> {
  const byMatch = new Map<number, PlayoffBracketMatch>();
  for (const game of winners) {
    if (game.match != null) byMatch.set(game.match, game);
  }

  const path = new Set<string>();
  const visit = (game: PlayoffBracketMatch | null | undefined): void => {
    if (!game) return;
    const key = bracketMatchKey(game);
    if (!key || path.has(key)) return;
    path.add(key);

    for (const priorMatch of [game.team1FromWinnerMatch, game.team2FromWinnerMatch]) {
      if (priorMatch != null) visit(byMatch.get(priorMatch));
    }

    if (game.round == null) return;
    for (const prior of winners) {
      if (prior.round == null || prior.round >= game.round) continue;
      if (prior.winnerRosterSlotId == null) continue;
      if (
        prior.winnerRosterSlotId === game.team1RosterSlotId ||
        prior.winnerRosterSlotId === game.team2RosterSlotId
      ) {
        visit(prior);
      }
    }
  };

  const champ = findChampionshipGame(winners);
  if (champ) {
    visit(champ);
    return path;
  }

  // Incomplete bracket / no champ tag yet: include non-placement games that are
  // not explicitly fed by a prior loser.
  for (const game of winners) {
    if (game.placement != null && game.placement !== 1) continue;
    if (game.team1FromLoserMatch != null || game.team2FromLoserMatch != null) continue;
    const key = bracketMatchKey(game);
    if (key) path.add(key);
  }
  return path;
}
