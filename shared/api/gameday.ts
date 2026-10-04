/** How many league cards the page loads at a time. */
export const GAMEDAY_PAGE_SIZE = 5;

export type GamedayPlayer = {
  playerId: string;
  slot: string;
  name: string;
  team: string | null;
  opponent: string;
  kickoff: number | null;
  live: boolean;
  projection: number | null;
  points: number | null;
};

export type GamedaySide = {
  name: string;
  record: string;
  avatarUrl: string | null;
  displayName: string | null;
  username: string | null;
  points: number;
  live: number;
  left: number;
  players: GamedayPlayer[];
};

export type GamedayReport = {
  leagueId: string;
  name: string;
  avatarUrl: string | null;
  diff: number;
  median: number | null;
  you: GamedaySide;
  opponent: GamedaySide;
};

export type GamedayLeagueRef = {
  leagueId: string;
  name: string;
};

export type GamedayResponse = {
  week: number | null;
  /** Eastern-time slate date, YYYY-MM-DD. */
  date: string;
  checkedAt: number;
  /** Earliest kickoff today, or null when nothing is scheduled. */
  firstKickoff: number | null;
  /** Every game today is final, or there is no game today. */
  slateFinal: boolean;
  /** Every non-best-ball league, in display order. Hidden ones are names only. */
  leagues: GamedayLeagueRef[];
  /** Leagues requested on this call. */
  reports: GamedayReport[];
  fresh: boolean;
};
