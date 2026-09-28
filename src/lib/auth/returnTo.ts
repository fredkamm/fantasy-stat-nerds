const STORAGE_KEY = "fsn.returnTo";

export function rememberReturnTo(path: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, path);
  } catch {
    // Private mode can reject storage. Sign-in still finishes on My leagues.
  }
}

export function takeReturnTo(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    return safeReturnPath(raw);
  } catch {
    return null;
  }
}

function safeReturnPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  if (raw.includes("://")) return null;
  return raw;
}
