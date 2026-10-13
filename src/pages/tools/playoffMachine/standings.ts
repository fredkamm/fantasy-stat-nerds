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

export function playoffStatus(
  teams: readonly PlayoffMachineTeam[],
  games: readonly PlayoffMachineGame[],
  winners: Readonly<Record<string, number>>,
  median: Readonly<Record<string, MedianCall>>,
  medianOn: boolean,
  weeks: readonly number[],
  playoffTeams: number | null,
): Map<number, "clinched" | "eliminated"> {
  const status = new Map<number, "clinched" | "eliminated">();
  if (playoffTeams == null || playoffTeams >= teams.length) return status;

  const projected = projectStandings(teams, games, winners, median);
  const winsById = new Map(projected.map((team) => [team.rosterId, team.wins]));
  const open = new Map<number, number>();
  const weeksPlayed = new Map<number, Set<number>>();
  for (const team of teams) open.set(team.rosterId, 0);

  for (const game of games) {
    if (winners[gameKey(game)] == null) {
      for (const rosterId of [game.homeRosterId, game.awayRosterId]) {
        if (!open.has(rosterId)) continue;
        open.set(rosterId, (open.get(rosterId) ?? 0) + 1);
      }
    }
    if (!medianOn) continue;
    for (const rosterId of [game.homeRosterId, game.awayRosterId]) {
      if (!open.has(rosterId)) continue;
      const played = weeksPlayed.get(rosterId) ?? new Set<number>();
      played.add(game.week);
      weeksPlayed.set(rosterId, played);
    }
  }

  if (medianOn) {
    for (const team of teams) {
      const played = weeksPlayed.get(team.rosterId);
      if (!played) continue;
      let unset = 0;
      for (const week of weeks) {
        if (!played.has(week)) continue;
        if (median[medianKey(week, team.rosterId)] != null) continue;
        unset += 1;
      }
      open.set(team.rosterId, (open.get(team.rosterId) ?? 0) + unset);
    }
  }

  const bounds = teams.map((team) => {
    const minWins = winsById.get(team.rosterId) ?? team.wins;
    return {
      rosterId: team.rosterId,
      minWins,
      maxWins: minWins + (open.get(team.rosterId) ?? 0),
    };
  });

  // Cautious bound: ignores that two rivals can't both win their game and ignores the median cap, so a clinch can show a little late but never wrongly.
  for (const team of bounds) {
    let canReach = 0;
    let strictlyAhead = 0;
    for (const other of bounds) {
      if (other.rosterId === team.rosterId) continue;
      if (other.maxWins >= team.minWins) canReach += 1;
      if (other.minWins > team.maxWins) strictlyAhead += 1;
    }
    if (canReach < playoffTeams) status.set(team.rosterId, "clinched");
    else if (strictlyAhead >= playoffTeams) status.set(team.rosterId, "eliminated");
  }

  return status;
}
