import type { ManagerAward } from "../../../shared/api/managerAwards";
import { formatSeasonSpan } from "./seasons";

export const MANAGER_AWARD_NAME: Record<ManagerAward["kind"], string> = {
  champion: "Champion",
  runnerUp: "Runner-up",
  scoringTitle: "Top scorer",
};

/** Hover / accessible label: "Champion · 2022, 2024" or "Champion ×5 · 2019–2024". */
export function managerAwardLabel(award: ManagerAward): string {
  const name = MANAGER_AWARD_NAME[award.kind];
  const span = formatSeasonSpan(award.seasons);
  const counted = award.count > 1 ? `${name} ×${award.count}` : name;
  return span ? `${counted} · ${span}` : counted;
}
