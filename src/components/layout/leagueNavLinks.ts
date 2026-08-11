export type LeagueNavLink = {
  to: string;
  label: string;
  end: boolean;
};

/** League section nav — stable Sleeper league id in the parent route. */
export function getLeagueNavLinks(_tipSeason: string | null): LeagueNavLink[] {
  return [
    { to: ".", label: "Overview", end: true },
    { to: "members", label: "Leaguemates", end: false },
    { to: "h2h", label: "H2H / Rivalries", end: false },
    { to: "seasons", label: "Playoffs", end: false },
    { to: "draft", label: "Drafts", end: false },
    { to: "settings-history", label: "Settings", end: false },
  ];
}
