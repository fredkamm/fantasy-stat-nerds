/**
 * League-scoped manager awards shown next to a name on member cards and profiles.
 * Counts are for this league history only — never cross-league.
 */

export const MANAGER_AWARD_KINDS = ["champion", "runnerUp", "scoringTitle"] as const;

export type ManagerAwardKind = (typeof MANAGER_AWARD_KINDS)[number];

export type ManagerAward = {
  kind: ManagerAwardKind;
  count: number;
  /** Season years for hover/labels, newest first when known. */
  seasons: string[];
};
