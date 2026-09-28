/**
 * League-scoped manager awards shown next to a name on member cards and profiles.
 * Counts are for this league history only — never cross-league.
 */

export type ManagerAwardKind = "champion" | "runnerUp" | "scoringTitle";

export type ManagerAward = {
  kind: ManagerAwardKind;
  count: number;
  /** Season years for hover/labels, newest first when known. */
  seasons: string[];
};
