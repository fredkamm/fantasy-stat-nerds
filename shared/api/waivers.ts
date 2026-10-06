export type WaiverIcon = "handcuff" | "trending" | "usage_up";

export type WaiverStyle = "Aggressive" | "Active" | "Steady" | "Conservative" | "Quiet";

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

export type WaiverSpend = {
  pos: string;
  pct: number;
};

type WaiverAvailabilityTag = "Out" | "IR" | "Sus" | "PUP" | "Bye";

export type WaiverAvailability = {
  name: string;
  pos: string;
  team: string | null;
  tag: WaiverAvailabilityTag;
};

export type WaiverMate = {
  name: string;
  avatar: string | null;
  self: boolean;
  needs: string[];
  faabLeft: number | null;
  style: WaiverStyle | null;
  avgBid: number | null;
  bidsWon: number | null;
  maxBid: number | null;
  winPct: number | null;
  spentByPos: WaiverSpend[] | null;
  outOrBye: WaiverAvailability[];
};

export type WaiverLeague = {
  leagueId: string;
  name: string;
  faabLeft: number | null;
  need: string | null;
  rosterFull: boolean;
  openSpots: number;
  adds: WaiverAdd[];
  leaguemates: WaiverMate[];
};

export type WaiversResponse = {
  week: number | null;
  checkedAt: number;
  leagues: WaiverLeague[];
};
