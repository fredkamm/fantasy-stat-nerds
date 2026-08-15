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
