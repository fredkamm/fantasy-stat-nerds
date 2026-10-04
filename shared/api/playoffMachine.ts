export type PlayoffMachineLeagueRef = {
  leagueId: string;
  name: string;
  avatarUrl: string | null;
};

export type PlayoffMachineStatus = "ready" | "empty" | "unsupported";

export type PlayoffMachineTeam = {
  rosterId: number;
  name: string;
  avatarUrl: string | null;
  displayName: string | null;
  username: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
};

export type PlayoffMachineGame = {
  week: number;
  homeRosterId: number;
  awayRosterId: number;
};

export type PlayoffMachineResponse = {
  leagues: PlayoffMachineLeagueRef[];
  leagueId: string | null;
  status: PlayoffMachineStatus;
  message: string | null;
  median: boolean;
  playoffTeams: number | null;
  weeks: number[];
  teams: PlayoffMachineTeam[];
  games: PlayoffMachineGame[];
};
