import type {
  PlayoffMachineGame,
  PlayoffMachineTeam,
} from "../../../../shared/api/playoffMachine";
import type { MedianCall } from "./median";

export function gameKey(
  game: Pick<PlayoffMachineGame, "week" | "homeRosterId" | "awayRosterId">,
): string {
  return `${game.week}:${game.homeRosterId}:${game.awayRosterId}`;
}

export function medianKey(week: number, rosterId: number): string {
  return `${week}:${rosterId}`;
}

export function projectStandings(
  teams: readonly PlayoffMachineTeam[],
  games: readonly PlayoffMachineGame[],
  winners: Readonly<Record<string, number>>,
  median: Readonly<Record<string, MedianCall>>,
): PlayoffMachineTeam[] {
  const rows = new Map<number, PlayoffMachineTeam>();
  for (const team of teams) {
    rows.set(team.rosterId, { ...team });
  }

  function bump(rosterId: number, field: "wins" | "losses") {
    const row = rows.get(rosterId);
    if (!row) return;
    row[field] += 1;
  }

  for (const game of games) {
    const winner = winners[gameKey(game)];
    if (winner == null) continue;
    if (winner === game.homeRosterId) {
      bump(game.homeRosterId, "wins");
      bump(game.awayRosterId, "losses");
    } else if (winner === game.awayRosterId) {
      bump(game.awayRosterId, "wins");
      bump(game.homeRosterId, "losses");
    }
  }

  for (const [key, call] of Object.entries(median)) {
    const rosterId = Number(key.slice(key.indexOf(":") + 1));
    if (!Number.isFinite(rosterId)) continue;
    bump(rosterId, call === "above" ? "wins" : "losses");
  }

  return [...rows.values()].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (a.losses !== b.losses) return a.losses - b.losses;
    if (b.ties !== a.ties) return b.ties - a.ties;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    return b.pointsAgainst - a.pointsAgainst;
  });
}
