export function shellPageTitle(pathname: string, leagueName: string | null): string {
  if (pathname === "/") return "Home";
  if (pathname === "/sign-in" || pathname.startsWith("/sign-in/")) return "Sign in";
  if (pathname === "/tools/lineup" || pathname.startsWith("/tools/lineup/"))
    return "Lineup";
  if (pathname === "/tools" || pathname.startsWith("/tools/")) return "Tools";
  if (pathname.startsWith("/leagues/")) return leagueName ?? "League";
  if (pathname.startsWith("/users/")) return "Leagues";
  if (pathname.startsWith("/technical-status")) return "Status";
  return "Fantasy Stat Nerds";
}

export function isHomeNavActive(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/users/");
}

export function isToolsNavActive(pathname: string): boolean {
  return pathname === "/tools" || pathname.startsWith("/tools/");
}
