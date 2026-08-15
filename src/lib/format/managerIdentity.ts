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
 * the title, and never prints "unavailable".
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
