import type {
  SeasonBracketGameDto,
  SeasonBracketRoundDto,
  SeasonManagerRef,
} from "../../../../shared/api/seasons";
import { cn } from "../../../lib/cn";
import { managerLabel } from "../../../lib/format/managerLabel";

export function PlayoffBracketTree({ rounds }: { rounds: SeasonBracketRoundDto[] }) {
  const nested = isHalvingTree(rounds);

  return (
    <div className="-mx-1 overflow-x-auto px-1 pt-4 pb-2">
      <div className="flex min-w-min items-stretch">
        {rounds.map((round, index) => (
          <div key={round.label} className="flex min-w-52 flex-col sm:min-w-56">
            <p className="mb-3 text-center text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
              {roundHeading(round, index, rounds.length)}
            </p>
            <div className="flex flex-1 flex-col">
              {nested && index < rounds.length - 1
                ? chunkPairs(round.games).map((pair, pairIndex) => (
                    <div
                      key={`${round.round}-${pairIndex}`}
                      className="relative flex flex-1 flex-col justify-around py-2 pr-6"
                    >
                      {pair.map((game, gameIndex) => (
                        <MatchCard key={`${game.match}-${gameIndex}`} game={game} />
                      ))}
                      {pair.length === 2 ? (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute top-[22%] right-0 bottom-[22%] w-5 rounded-r-sm border-t border-r border-b border-(--border)"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute top-1/2 right-0 w-5 border-t border-(--border)"
                        />
                      )}
                    </div>
                  ))
                : round.games.map((game, gameIndex) => (
                    <div
                      key={`${game.match}-${gameIndex}`}
                      className="flex flex-1 flex-col justify-center py-2"
                    >
                      <MatchCard game={game} />
                    </div>
                  ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchCard({ game }: { game: SeasonBracketGameDto }) {
  return (
    <article
      className={cn(
        "w-48 overflow-hidden rounded-md border bg-(--surface-elevated) sm:w-52",
        game.isChampionship ? "border-(--accent)" : "border-(--border)",
      )}
    >
      <ul>
        <TeamRow
          team={game.team1}
          score={game.team1Score}
          winner={game.winner}
          loser={game.loser}
        />
        <TeamRow
          team={game.team2}
          score={game.team2Score}
          winner={game.winner}
          loser={game.loser}
          divider
        />
      </ul>
    </article>
  );
}

function TeamRow({
  team,
  score,
  winner,
  loser,
  divider = false,
}: {
  team: SeasonManagerRef | null;
  score: number | null;
  winner: SeasonManagerRef | null;
  loser: SeasonManagerRef | null;
  divider?: boolean;
}) {
  const won = sameManager(team, winner);
  const lost = sameManager(team, loser);

  return (
    <li
      className={cn(
        "flex items-center justify-between gap-3 px-2.5 py-2 text-sm",
        divider && "border-t border-(--border)",
        won && "bg-(--accent-soft)",
      )}
    >
      <span
        className={cn(
          "min-w-0 truncate font-medium",
          won && "text-(--accent)",
          lost && "text-(--text-secondary)",
          !team && "text-(--text-secondary)",
        )}
      >
        {team ? managerLabel(team) : "Bye"}
      </span>
      <span
        className={cn(
          "font-stat shrink-0 text-sm",
          won && "font-semibold text-(--accent)",
          lost && "text-(--text-secondary)",
          score == null && "text-(--text-secondary)",
        )}
      >
        {score == null ? "—" : score.toFixed(1)}
      </span>
    </li>
  );
}

function sameManager(a: SeasonManagerRef | null, b: SeasonManagerRef | null): boolean {
  if (!a || !b) return false;
  if (a.managerId && b.managerId) return a.managerId === b.managerId;
  if (a.rosterSlotId != null && b.rosterSlotId != null)
    return a.rosterSlotId === b.rosterSlotId;
  return false;
}

function isHalvingTree(rounds: SeasonBracketRoundDto[]): boolean {
  if (rounds.length < 2) return false;
  for (let i = 0; i < rounds.length - 1; i += 1) {
    const current = rounds[i]!.games.length;
    const next = rounds[i + 1]!.games.length;
    if (current === 0 || next === 0 || current !== next * 2) return false;
  }
  return true;
}

function chunkPairs(games: SeasonBracketGameDto[]): SeasonBracketGameDto[][] {
  const pairs: SeasonBracketGameDto[][] = [];
  for (let i = 0; i < games.length; i += 2) {
    pairs.push(games.slice(i, i + 2));
  }
  return pairs;
}

function roundHeading(
  round: SeasonBracketRoundDto,
  index: number,
  total: number,
): string {
  if (
    round.games.some((game) => game.isChampionship) ||
    (index === total - 1 && round.games.length === 1)
  ) {
    return "Championship";
  }
  if (index === total - 2 && round.games.length <= 2) return "Semifinals";
  if (index === 0 && round.games.length >= 4) return "Quarterfinals";
  if (round.round != null) return `Round ${round.round}`;
  return round.label;
}
