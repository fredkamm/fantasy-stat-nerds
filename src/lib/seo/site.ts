const SITE_NAME = "Fantasy Stat Nerds";

export const DEFAULT_TITLE = "Fantasy Stat Nerds — Sleeper NFL League Stats & History";

export function formatPageTitle(pageTitle?: string): string {
  if (!pageTitle?.trim()) {
    return DEFAULT_TITLE;
  }

  return `${pageTitle.trim()} | ${SITE_NAME}`;
}
