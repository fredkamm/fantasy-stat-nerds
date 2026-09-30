export type InjuryActionKind = "move_off_ir" | "move_to_ir" | "bench" | "watch";

export type InjuryPlayer = {
  playerId: string;
  name: string;
  position: string | null;
  team: string | null;
};

export type InjuryAction = InjuryPlayer & {
  action: InjuryActionKind;
  reason: string;
};

type InjuryLeagueStatus = "needs_attention" | "watch" | "all_set" | "no_roster";

export type InjuryLeague = {
  leagueId: string;
  name: string;
  status: InjuryLeagueStatus;
  ir: { used: number; slots: number };
  actions: InjuryAction[];
  onIr: InjuryPlayer[];
};

export type InjuriesResponse = {
  week: number | null;
  checkedAt: number;
  leagues: InjuryLeague[];
};
