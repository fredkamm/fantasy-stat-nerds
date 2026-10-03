export type WaiverIcon = "handcuff" | "trending" | "usage_up";

export type WaiverStyle = "Aggressive" | "Average" | "Conservative";

export type WaiverAdd = {
  playerId: string;
  name: string;
  position: string;
  team: string | null;
  projection: number | null;
  bid: number | null;
  drop: { playerId: string; name: string } | null;
  icons: WaiverIcon[];
};

export type WaiverMate = {
  name: string;
  need: string;
  faabLeft: number | null;
  style: WaiverStyle | null;
};

export type WaiverLeague = {
  leagueId: string;
  name: string;
  faabLeft: number | null;
  need: string | null;
  rosterFull: boolean;
  adds: WaiverAdd[];
  leaguemates: WaiverMate[];
};

export type WaiversResponse = {
  week: number | null;
  checkedAt: number;
  leagues: WaiverLeague[];
};
