import type {
  MatchupEntry,
  MatchupOutcome,
  NormalizedMatchup,
} from "../../shared/domain/matchup";
import type { ManagerId } from "../../shared/domain/ids";

export type SideView = {
  entry: MatchupEntry;
  score: number;
  opponent: MatchupEntry;
  opponentScore: number;
  outcome: Exclude<MatchupOutcome, "unavailable">;
  stage: NormalizedMatchup["stage"];
  matchup: NormalizedMatchup;
};

/** Completed two-team games only — excludes bye/incomplete/malformed. */
export function iterCountableSides(matchups: NormalizedMatchup[]): SideView[] {
  const sides: SideView[] = [];
  for (const matchup of matchups) {
    if (!matchup.countsAsGame || !matchup.home || !matchup.away) continue;
    if (matchup.home.points.kind !== "value" || matchup.away.points.kind !== "value")
      continue;

    const homeScore = matchup.home.points.value;
    const awayScore = matchup.away.points.value;
    const homeOutcome =
      matchup.outcomeForHome === "unavailable" ? null : matchup.outcomeForHome;
    if (!homeOutcome) continue;

    sides.push({
      entry: matchup.home,
      score: homeScore,
      opponent: matchup.away,
      opponentScore: awayScore,
      outcome: homeOutcome,
      stage: matchup.stage,
      matchup,
    });
    sides.push({
      entry: matchup.away,
      score: awayScore,
      opponent: matchup.home,
      opponentScore: homeScore,
      outcome: invert(homeOutcome),
      stage: matchup.stage,
      matchup,
    });
  }
  return sides;
}

function invert(
  outcome: Exclude<MatchupOutcome, "unavailable">,
): Exclude<MatchupOutcome, "unavailable"> {
  if (outcome === "win") return "loss";
  if (outcome === "loss") return "win";
  return "tie";
}

export function sidesForManager(
  matchups: NormalizedMatchup[],
  managerId: ManagerId,
): SideView[] {
  return iterCountableSides(matchups).filter(
    (side) => side.entry.managerId === managerId,
  );
}

export function managerHasCountableGames(
  matchups: NormalizedMatchup[],
  managerId: ManagerId,
): boolean {
  return sidesForManager(matchups, managerId).length > 0;
}
