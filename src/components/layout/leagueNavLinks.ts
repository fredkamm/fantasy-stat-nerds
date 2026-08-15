export type LeagueNavLink = {
  to: string;
  label: string;
  end: boolean;
};

/** League section nav — stable Sleeper league id in the parent route. */
export function getLeagueNavLinks(): LeagueNavLink[] {
  return [
    { to: ".", label: "Overview", end: true },
    { to: "members", label: "Leaguemates", end: false },
    { to: "h2h", label: "H2H / Rivalries", end: false },
    { to: "playoffs", label: "Playoffs", end: true },
    { to: "draft", label: "Drafts", end: false },
    { to: "seasons", label: "Seasons", end: false },
  ];
}

export function leagueNavHref(base: string, link: LeagueNavLink): string {
  return link.to === "." ? base : `${base}/${link.to}`;
}

export function isLeagueNavPathActive(
  pathname: string,
  href: string,
  end: boolean,
): boolean {
  const path = pathname.replace(/\/$/, "") || "/";
  const target = href.replace(/\/$/, "") || "/";
  if (end) return path === target;
  return path === target || path.startsWith(`${target}/`);
}
