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

export function clearFocusUserId(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode / blocked storage — list order stays unchanged.
  }
}

/** Pin each present id to the top, in the given order. Missing and duplicate ids are skipped. */
export function pinFocusManager<T extends { managerId: string }>(
  managers: T[],
  focusUserIds: readonly string[],
): T[] {
  if (focusUserIds.length === 0) return managers;
  const pinned: T[] = [];
  const usedIds = new Set<string>();
  for (const id of focusUserIds) {
    if (!id || usedIds.has(id)) continue;
    const match = managers.find((manager) => manager.managerId === id);
    if (!match) continue;
    usedIds.add(id);
    pinned.push(match);
  }
  if (pinned.length === 0) return managers;
  const rest = managers.filter((manager) => !usedIds.has(manager.managerId));
  return [...pinned, ...rest];
}
