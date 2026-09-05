export const SITE_URL = "https://fantasystatnerds.com";

export const SITE_NAME = "Fantasy Stat Nerds";

export const DEFAULT_TITLE = "Fantasy Stat Nerds — Sleeper NFL League Stats & History";

export const DEFAULT_DESCRIPTION =
  "Free Sleeper fantasy football stats and league history: head-to-head records, playoff history, drafts, pick lineage, and dynasty analytics. No account required. Not affiliated with Sleeper.";

export const DEFAULT_OG_IMAGE = `${SITE_URL}/brand/FSNlogo.png`;

export function formatPageTitle(pageTitle?: string): string {
  if (!pageTitle?.trim()) {
    return DEFAULT_TITLE;
  }

  return `${pageTitle.trim()} | ${SITE_NAME}`;
}
