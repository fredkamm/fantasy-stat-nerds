import type {
  SeasonBracketGameDto,
  SeasonBracketRoundDto,
  SeasonManagerRef,
  SeasonStandingRow,
} from "../../../../shared/api/seasons";
import { cn } from "../../../lib/cn";
import { managerLabel } from "../../../lib/format/managerLabel";
import { AwardGlyph } from "../awards/AwardGlyph";

export function PlayoffBracketTree({
  rounds,
  standings,
}: {
  rounds: SeasonBracketRoundDto[];
  standings: SeasonStandingRow[];
}) {
  if (rounds.length === 0) return null;
  const nodes = Math.max(...rounds.map((round) => round.games.length), 1);
  const height = Math.max(440, nodes * 112);

  return (
    <div className="mt-5.5 [scrollbar-width:none] overflow-x-auto pb-3 sm:mt-6.5 [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max min-w-full items-stretch">
        {rounds.map((round, index) => (
          <div key={round.label} className="contents">
            <RoundColumn
              round={round}
              index={index}
              total={rounds.length}
              height={height}
              standings={standings}
            />
            {index < rounds.length - 1 ? (
              <Connector
                from={round.games.length}
                to={rounds[index + 1]?.games.length ?? 0}
                height={height}
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function RoundColumn({
  round,
  index,
  total,
  height,
  standings,
}: {
  round: SeasonBracketRoundDto;
  index: number;
  total: number;
  height: number;
  standings: SeasonStandingRow[];
}) {
  const labels = roundLabels(round, index, total);
  const count = Math.max(round.games.length, 1);

  return (
    <div className="flex w-max shrink-0 flex-col">
      <p
        className={cn(
          "mb-3.5 flex h-[22px] items-end font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-[0.12em] uppercase",
          labels.final ? "text-(--accent)" : "text-(--text-secondary)",
        )}
      >
        <span className="sm:hidden">{labels.short}</span>
        <span className="hidden sm:inline">{labels.long}</span>
      </p>
      <div className="relative w-max" style={{ height }}>
        <div className="invisible h-0 w-max overflow-hidden" aria-hidden>
          {round.games.flatMap((game, gameIndex) =>
            matchSlots(game, standings).map((slot) => (
              <span
                key={`${gameIndex}-${slot.key}`}
                className="block text-[15px] whitespace-nowrap"
              >
                {slot.seed} {slot.name} {slot.bye ? "bye" : slot.score}
              </span>
            )),
          )}
        </div>
        {round.games.map((game, gameIndex) => (
          <div
            key={`${game.match ?? gameIndex}-${gameIndex}`}
            className="absolute right-0 left-0 -translate-y-1/2"
            style={{ top: `${((gameIndex + 0.5) / count) * 100}%` }}
          >
            <Match game={game} standings={standings} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Match({
  game,
  standings,
}: {
  game: SeasonBracketGameDto;
  standings: SeasonStandingRow[];
}) {
  const slots = matchSlots(game, standings);
  const bye = slots.length === 1 && slots[0]?.bye;

  return (
    <div className={cn(bye && "py-1")}>
      {slots.map((slot, index) => (
        <SlotRow
          key={slot.key}
          slot={slot}
          first={index === 0}
          championship={game.isChampionship}
          byeNode={Boolean(bye)}
        />
      ))}
    </div>
  );
}

type Slot = {
  key: string;
  team: SeasonManagerRef | null;
  name: string;
  seed: string;
  score: string;
  bye: boolean;
  won: boolean;
  lost: boolean;
  champion: boolean;
};

function SlotRow({
  slot,
  first,
  championship,
  byeNode,
}: {
  slot: Slot;
  first: boolean;
  championship: boolean;
  byeNode: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-x-2 py-1.5 text-[13px] leading-[1.3] sm:py-2.25 sm:text-[15px]",
        !byeNode && "border-b",
        !byeNode && first && "border-t",
        !byeNode && (championship ? "border-[#2e6b66]" : "border-[#1c2633]"),
        slotTone(slot),
      )}
    >
      <span className="flex min-w-0 items-baseline gap-x-0.75 sm:gap-x-2">
        <span
          className={cn(
            "min-w-2 text-right font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tabular-nums sm:min-w-4 sm:text-xs",
            slot.champion
              ? "text-(--accent)"
              : slot.lost || slot.bye
                ? "text-[#76879b]"
                : "text-[#93a1b3]",
          )}
        >
          {slot.seed}
        </span>
        <span className="flex items-center gap-1 font-medium whitespace-nowrap">
          {slot.name}
          {slot.champion ? (
            <AwardGlyph
              kind="champion"
              className="[&_svg]:size-[13px]! sm:[&_svg]:size-4!"
            />
          ) : null}
        </span>
      </span>
      {slot.bye ? (
        <span className="ml-2 font-['JetBrains_Mono',ui-monospace,monospace] text-[10px] font-medium tracking-widest text-[#76879b] uppercase sm:text-[11px]">
          bye
        </span>
      ) : (
        <span className="font-display ml-2 text-[13px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[15px]">
          {slot.score}
        </span>
      )}
    </div>
  );
}

function slotTone(slot: Slot): string {
  if (slot.champion) return "text-(--accent)";
  if (slot.lost || slot.bye) return "text-[#76879b]";
  return "text-(--text-primary)";
}

function slotsFor(game: SeasonBracketGameDto): Slot[] {
  const one = side(game, "team1");
  const two = side(game, "team2");
  if (one.team && !two.team)
    return [{ ...one, bye: true, won: false, lost: true, champion: false }];
  if (two.team && !one.team)
    return [{ ...two, bye: true, won: false, lost: true, champion: false }];
  return [one, two];
}

function side(game: SeasonBracketGameDto, which: "team1" | "team2"): Slot {
  const team = game[which];
  const score = which === "team1" ? game.team1Score : game.team2Score;
  const won = sameManager(team, game.winner);
  const lost = sameManager(team, game.loser);
  return {
    key: which,
    team,
    name: team ? managerLabel(team) : "—",
    seed: "",
    score: score == null ? "—" : score.toFixed(1),
    bye: false,
    won,
    lost,
    champion: Boolean(game.isChampionship && won),
  };
}

function matchSlots(game: SeasonBracketGameDto, standings: SeasonStandingRow[]): Slot[] {
  return slotsFor(game).map((slot) => ({
    ...slot,
    seed: seedLabel(slot.team, standings),
  }));
}

function seedLabel(
  team: SeasonManagerRef | null,
  standings: SeasonStandingRow[],
): string {
  if (!team) return "—";
  const index = standings.findIndex((row) => sameManager(row.manager, team));
  return index >= 0 ? String(index + 1) : "—";
}

function Connector({ from, to, height }: { from: number; to: number; height: number }) {
  const count = Math.max(from, 1);
  const pair = to > 0 && from === to * 2;
  const lines: {
    top: number;
    kind: "in" | "out" | "down" | "across";
    height?: number;
  }[] = [];

  if (pair) {
    for (let index = 0; index < from; index += 2) {
      const topA = ((index + 0.5) / count) * 100;
      const topB = ((index + 1.5) / count) * 100;
      const mid = (topA + topB) / 2;
      lines.push(
        { top: topA, kind: "in" },
        { top: topB, kind: "in" },
        { top: topA, kind: "down", height: topB - topA },
        { top: mid, kind: "out" },
      );
    }
  } else {
    for (let index = 0; index < from; index += 1) {
      lines.push({ top: ((index + 0.5) / count) * 100, kind: "across" });
    }
  }

  return (
    <div className="flex w-2 shrink-0 flex-col sm:w-8">
      <div className="mb-3.5 h-[22px]" />
      <div className="relative" style={{ height }}>
        {lines.map((line, index) => (
          <i
            key={`${line.kind}-${line.top}-${index}`}
            aria-hidden
            className={cn(
              "absolute block bg-[#243141]",
              line.kind === "in" && "left-0 h-px w-1/2",
              line.kind === "out" && "left-1/2 h-px w-1/2",
              line.kind === "down" && "left-1/2 w-px",
              line.kind === "across" && "right-0 left-0 h-px",
            )}
            style={{
              top: `${line.top}%`,
              height: line.kind === "down" ? `${line.height}%` : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function sameManager(a: SeasonManagerRef | null, b: SeasonManagerRef | null): boolean {
  if (!a || !b) return false;
  if (a.managerId && b.managerId) return a.managerId === b.managerId;
  if (a.rosterSlotId != null && b.rosterSlotId != null) {
    return a.rosterSlotId === b.rosterSlotId;
  }
  return false;
}

function roundLabels(
  round: SeasonBracketRoundDto,
  index: number,
  total: number,
): { short: string; long: string; final: boolean } {
  const long = roundHeading(round, index, total);
  const final = long === "Championship";
  const short = final
    ? "Final"
    : long === "Semifinals"
      ? "Semis"
      : long === "Quarterfinals"
        ? "QF"
        : long.replace("Round ", "R");
  return { short, long, final };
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
