/** Visible top-bar title. League routes return null — the league header replaces it. */
export function shellPageTitle(pathname: string): string | null {
  if (pathname.startsWith("/leagues/")) return null;
  if (pathname === "/") return "Home";
  if (pathname === "/sign-in" || pathname.startsWith("/sign-in/")) return "Sign in";
  if (pathname === "/link-sleeper") return "Link Sleeper";
  if (pathname === "/my-leagues") return "My leagues";
  if (pathname === "/portfolio") return "Portfolio";
  if (pathname === "/account") return "Account";
  if (pathname === "/terms") return "Terms";
  if (pathname === "/privacy") return "Privacy";
  if (pathname === "/billing/success") return "Pro";
  if (pathname === "/tools/lineup" || pathname.startsWith("/tools/lineup/"))
    return "Lineup";
  if (pathname === "/tools/injuries" || pathname.startsWith("/tools/injuries/"))
    return "Injuries";
  if (pathname === "/tools/waivers" || pathname.startsWith("/tools/waivers/"))
    return "Waivers";
  if (pathname === "/tools/gameday" || pathname.startsWith("/tools/gameday/"))
    return "Gameday";
  if (
    pathname === "/tools/playoff-machine" ||
    pathname.startsWith("/tools/playoff-machine/")
  )
    return "Playoff Machine";
  if (pathname === "/tools" || pathname.startsWith("/tools/")) return "Tools";
  if (pathname.startsWith("/users/")) return "Leagues";
  if (pathname === "/technical-status" || pathname.startsWith("/technical-status/"))
    return "Status";
  return "Fantasy Stat Nerds";
}

export function isHomeNavActive(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/users/");
}

export function isToolsNavActive(pathname: string): boolean {
  return pathname === "/tools" || pathname.startsWith("/tools/");
}
