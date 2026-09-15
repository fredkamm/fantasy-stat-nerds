import { managerLabel } from "./managerLabel";

export type ManagerIdentityInput = {
  displayName?: string | null;
  username?: string | null;
  teamName?: string | null;
  managerId?: string | null;
};

function normalize(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function sameIgnoreCase(a: string, b: string): boolean {
  return a.localeCompare(b, undefined, { sensitivity: "accent" }) === 0;
}

/** Display name, username, or manager id — never a fallback sentence. */
export function managerTitle(input: ManagerIdentityInput): string {
  return managerLabel(input);
}

/**
 * Secondary line under a manager title. Drops username/team when they duplicate
 * the title.
 */
export function managerSubtitle(input: ManagerIdentityInput): string | null {
  const title = managerTitle(input);
  const username = normalize(input.username);
  const teamName = normalize(input.teamName);
  const handle = username && !sameIgnoreCase(username, title) ? `@${username}` : null;
  const team = teamName && !sameIgnoreCase(teamName, title) ? teamName : null;
  const parts = [handle, team].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** Team name for a season row. Sleeper league users often omit username and team_name. */
export function seasonTeamLabel(input: {
  teamName?: string | null;
  username?: string | null;
  displayName?: string | null;
}): string | null {
  return (
    normalize(input.teamName) ?? normalize(input.username) ?? normalize(input.displayName)
  );
}
