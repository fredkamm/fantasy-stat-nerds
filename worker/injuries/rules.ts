import type { Player } from "../../shared/domain/player";
import { injuryToken, playerName, statusToken } from "../../shared/sleeper/slots";
import type {
  InjuryAction,
  InjuryActionKind,
  InjuryLeague,
  InjuryPlayer,
} from "../../shared/api/injuries";

const ALWAYS_ELIGIBLE_STATUS: Record<string, string> = {
  "injured reserve": "IR",
  "physically unable to perform": "PUP",
  "non football injury": "NFI",
};

const ALWAYS_ELIGIBLE_INJURY: Record<string, string> = {
  ir: "IR",
  pup: "PUP",
};

const SETTING_ELIGIBILITY: Record<
  string,
  { key: string; line: string; blocked: string }
> = {
  out: { key: "reserve_allow_out", line: "Out", blocked: "Out" },
  doubtful: {
    key: "reserve_allow_doubtful",
    line: "Doubtful",
    blocked: "Doubtful",
  },
  sus: { key: "reserve_allow_sus", line: "Suspended", blocked: "Suspended" },
  suspended: { key: "reserve_allow_sus", line: "Suspended", blocked: "Suspended" },
  na: { key: "reserve_allow_na", line: "NA", blocked: "NA" },
  dnr: { key: "reserve_allow_dnr", line: "DNR", blocked: "DNR" },
  cov: { key: "reserve_allow_cov", line: "COVID", blocked: "COVID" },
  covid: { key: "reserve_allow_cov", line: "COVID", blocked: "COVID" },
  "covid-19": { key: "reserve_allow_cov", line: "COVID", blocked: "COVID" },
};

const ACTION_ORDER: Record<InjuryActionKind, number> = {
  move_off_ir: 0,
  move_to_ir: 1,
  bench: 2,
  watch: 3,
};

type Marks = { injury: string; status: string };

type Eligibility = {
  eligible: boolean;
  line: string | null;
  blocked: string | null;
};

type InjuryCheckInput = {
  leagueId: string;
  name: string;
  settings: Record<string, unknown> | null;
  starters: string[] | null | undefined;
  players: string[] | null | undefined;
  reserve: string[] | null | undefined;
  taxi: string[] | null | undefined;
  rosterFound: boolean;
  catalog: ReadonlyMap<string, Player>;
};

function keptIds(ids: string[] | null | undefined): string[] {
  return (ids ?? []).filter((id) => id && id !== "0");
}

function settingOn(settings: Record<string, unknown> | null, key: string): boolean {
  const value = settings?.[key];
  return value === true || value === 1;
}

function marks(player: Player): Marks {
  return {
    injury: injuryToken(player),
    status: statusToken(player),
  };
}

function eligibility(
  player: Player,
  settings: Record<string, unknown> | null,
): Eligibility {
  const { injury, status } = marks(player);
  const statusLine = ALWAYS_ELIGIBLE_STATUS[status];
  if (statusLine) return { eligible: true, line: statusLine, blocked: null };
  const injuryLine = ALWAYS_ELIGIBLE_INJURY[injury];
  if (injuryLine) return { eligible: true, line: injuryLine, blocked: null };
  const setting = SETTING_ELIGIBILITY[injury];
  if (setting) {
    const allowed = settingOn(settings, setting.key);
    return {
      eligible: allowed,
      line: setting.line,
      blocked: allowed ? null : setting.blocked,
    };
  }
  return { eligible: false, line: status || "Active", blocked: status || "Active" };
}

function outOrDoubtful(player: Player): "Out" | "Doubtful" | null {
  const injury = marks(player).injury;
  if (injury === "out") return "Out";
  if (injury === "doubtful") return "Doubtful";
  return null;
}

function toPlayer(playerId: string, player: Player | null): InjuryPlayer {
  return {
    playerId,
    name: playerName(player, playerId),
    position: player?.position ?? null,
    team: player?.team ?? null,
  };
}

function irSlots(settings: Record<string, unknown> | null): number {
  const value = settings?.reserve_slots;
  const slots = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(slots)) return 0;
  return Math.max(0, Math.trunc(slots));
}

type Location = "start" | "bench" | "ir" | "taxi";

function moveOffReason(row: Eligibility): string {
  return row.blocked ?? row.line ?? "Active";
}

export function checkInjuries(input: InjuryCheckInput): InjuryLeague {
  const slots = irSlots(input.settings);
  if (!input.rosterFound) {
    return {
      leagueId: input.leagueId,
      name: input.name,
      status: "no_roster",
      ir: { used: 0, slots },
      actions: [],
      onIr: [],
    };
  }

  const starters = keptIds(input.starters);
  const reserve = keptIds(input.reserve);
  const taxi = keptIds(input.taxi);
  const players = keptIds(input.players);
  const starterIds = new Set(starters);
  const reserveIds = new Set(reserve);
  const taxiIds = new Set(taxi);
  const bench = players.filter(
    (playerId) =>
      !starterIds.has(playerId) && !reserveIds.has(playerId) && !taxiIds.has(playerId),
  );
  const used = reserve.length;

  const locations = new Map<string, Location>();
  for (const playerId of starters) {
    if (!reserveIds.has(playerId) && !taxiIds.has(playerId))
      locations.set(playerId, "start");
  }
  for (const playerId of bench) locations.set(playerId, "bench");
  for (const playerId of reserve) locations.set(playerId, "ir");
  for (const playerId of taxi) locations.set(playerId, "taxi");

  const actions: InjuryAction[] = [];
  const onIr: InjuryPlayer[] = [];
  const seen = new Set<string>();

  const push = (
    action: InjuryActionKind,
    playerId: string,
    player: Player | null,
    reason: string,
  ) => {
    const key = `${action}:${playerId}`;
    if (seen.has(key)) return;
    seen.add(key);
    actions.push({
      ...toPlayer(playerId, player),
      action,
      reason,
    });
  };

  for (const playerId of reserve) {
    const player = input.catalog.get(playerId) ?? null;
    if (!player) {
      push("move_off_ir", playerId, null, "Unknown");
      continue;
    }
    const row = eligibility(player, input.settings);
    if (!row.eligible) push("move_off_ir", playerId, player, moveOffReason(row));
  }

  for (const playerId of [...starters, ...bench]) {
    const player = input.catalog.get(playerId);
    if (!player) continue;
    const row = eligibility(player, input.settings);
    if (row.eligible) push("move_to_ir", playerId, player, row.line ?? "");
  }

  for (const playerId of players) {
    const player = input.catalog.get(playerId);
    if (!player) continue;
    const watch = outOrDoubtful(player);
    if (!watch) continue;
    const where = locations.get(playerId);
    if (!where) continue;
    if (seen.has(`move_to_ir:${playerId}`)) continue;
    const row = eligibility(player, input.settings);
    if (where === "ir") {
      if (row.eligible) onIr.push(toPlayer(playerId, player));
      else push("move_off_ir", playerId, player, moveOffReason(row));
      continue;
    }
    if (row.eligible && (where === "start" || where === "bench")) {
      push("move_to_ir", playerId, player, row.line ?? watch);
      continue;
    }
    if (where === "bench") continue;
    push("watch", playerId, player, watch);
  }

  actions.sort(
    (a, b) =>
      ACTION_ORDER[a.action] - ACTION_ORDER[b.action] || a.name.localeCompare(b.name),
  );

  const attention = actions.some(
    (row) => row.action === "move_off_ir" || row.action === "move_to_ir",
  );
  const watching = actions.some((row) => row.action === "watch");
  const status = attention ? "needs_attention" : watching ? "watch" : "all_set";

  return {
    leagueId: input.leagueId,
    name: input.name,
    status,
    ir: { used, slots },
    actions,
    onIr,
  };
}
