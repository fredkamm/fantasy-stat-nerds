import { countLabel } from "../../lib/format/count";
import type { LeagueChrome } from "./shell/leagueChrome";

export function leagueInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /[A-Za-z0-9]/.test(word));
  const first = words[0];
  const second = words[1];
  if (!first) return "LG";
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0]}${second[0]}`.toUpperCase();
}

export function leagueMetaLine(league: LeagueChrome): string | null {
  const parts: string[] = [];
  if (league.leagueType) parts.push(league.leagueType);
  if (league.totalRosters != null) parts.push(countLabel(league.totalRosters, "team"));
  if (league.firstSeason) parts.push(`Since ${league.firstSeason}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}
