export function leagueChromeForPath<T extends { leagueId: string }>(
  pathname: string,
  league: T | null,
): T | null {
  if (!league) return null;
  const base = `/leagues/${league.leagueId}`;
  return pathname === base || pathname.startsWith(`${base}/`) ? league : null;
}
