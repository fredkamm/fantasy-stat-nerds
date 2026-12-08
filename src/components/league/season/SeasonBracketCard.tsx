import type {
  SeasonBracketRoundDto,
  SeasonStandingRow,
} from "../../../../shared/api/seasons";
import { PlayoffBracketTree } from "./PlayoffBracketTree";

export function SeasonBracketCard({
  rounds,
  standings,
}: {
  rounds: SeasonBracketRoundDto[];
  standings: SeasonStandingRow[];
}) {
  return <PlayoffBracketTree rounds={rounds} standings={standings} />;
}
