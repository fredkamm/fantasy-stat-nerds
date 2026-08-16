import { GitFork } from "lucide-react";
import type { SeasonBracketRoundDto } from "../../../../shared/api/seasons";
import { CollapsibleCard } from "../../ui/CollapsibleCard";
import { PlayoffBracketTree } from "./PlayoffBracketTree";

export function SeasonBracketCard({
  rounds,
  open,
  onToggle,
}: {
  rounds: SeasonBracketRoundDto[];
  open: boolean;
  onToggle: () => void;
}) {
  const gameCount = rounds.reduce((n, round) => n + round.games.length, 0);

  return (
    <CollapsibleCard
      id="bracket"
      title="Playoff bracket"
      icon={GitFork}
      iconTone="warning"
      open={open}
      onToggle={onToggle}
      preview={`${gameCount} playoff game${gameCount === 1 ? "" : "s"}`}
    >
      <PlayoffBracketTree rounds={rounds} />
    </CollapsibleCard>
  );
}
