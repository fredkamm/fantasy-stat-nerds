const STORAGE_KEY = "fsn:focusUserId";

export function rememberFocusUserId(userId: string): void {
  const trimmed = userId.trim();
  if (!trimmed) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, trimmed);
  } catch {
    // Private mode / blocked storage — list order stays unchanged.
  }
}

export function readFocusUserId(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Profile leagues list when this tab already looked up a Sleeper user. */
export function focusUserLeaguesPath(): string | null {
  const userId = readFocusUserId();
  return userId ? `/users/${encodeURIComponent(userId)}` : null;
}

export function pinFocusManager<T extends { managerId: string }>(
  managers: T[],
  focusUserId: string | null,
): T[] {
  if (!focusUserId) return managers;
  const index = managers.findIndex((manager) => manager.managerId === focusUserId);
  if (index <= 0) return managers;
  const next = [...managers];
  const [match] = next.splice(index, 1);
  return match ? [match, ...next] : managers;
}
