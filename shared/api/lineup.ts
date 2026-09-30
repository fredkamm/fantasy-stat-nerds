export type LineupReason =
  | "empty"
  | "bye"
  | "out"
  | "ir"
  | "doubtful"
  | "questionable"
  | "upgrade"
  | "pup"
  | "suspended"
  | "inactive"
  | "covid"
  | "dnr"
  | "unknown_player"
  | "no_team";

export type LineupSignal = "usage_up" | "soft_matchup";

export type LineupGame = { opponent: string; home: boolean; kickoff: number | null };

export type LineupPlayer = {
  playerId: string;
  name: string;
  position: string | null;
  game: LineupGame | null;
  projection: number | null;
};

export type LineupProblem = {
  slot: string;
  reason: LineupReason;
  starter: LineupPlayer | null;
  swaps: Array<LineupPlayer & { gain: number | null }>;
};

export type LineupTiming = {
  flexSlot: string;
  flex: LineupPlayer;
  regularSlot: string;
  regular: LineupPlayer;
};

export type LineupIdea = {
  slot: string;
  bench: LineupPlayer;
  starter: LineupPlayer;
  gap: number;
  signals: LineupSignal[];
};

export type LineupLeagueStatus =
  "needs_attention" | "close_call" | "all_set" | "no_roster";

export type LineupLeague = {
  leagueId: string;
  name: string;
  status: LineupLeagueStatus;
  problems: LineupProblem[];
  timing: LineupTiming[];
  ideas: LineupIdea[];
};

export type LineupResponse = {
  week: number | null;
  checkedAt: number;
  projectionsAvailable: boolean;
  leagues: LineupLeague[];
};
