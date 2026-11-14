export type StandingsRow = {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
};

/** Sleeper standing order: wins, fewer losses, ties, points for, points against. */
export function compareByStandings(a: StandingsRow, b: StandingsRow): number {
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (a.losses !== b.losses) return a.losses - b.losses;
  if (b.ties !== a.ties) return b.ties - a.ties;
  if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
  return b.pointsAgainst - a.pointsAgainst;
}
