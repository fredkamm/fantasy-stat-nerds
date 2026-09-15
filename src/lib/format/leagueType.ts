import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";

export type LeagueTypeLabel = NonNullable<DiscoveryLeagueCard["leagueType"]>;

export function leagueTypeTone(
  leagueType: LeagueTypeLabel,
): "accent" | "warning" | "info" {
  if (leagueType === "Dynasty") return "accent";
  if (leagueType === "Keeper") return "warning";
  return "info";
}
