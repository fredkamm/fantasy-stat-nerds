import type { Player } from "../../shared/domain/player";
import type {
  InjuryAction,
  InjuryActionKind,
  InjuryLeague,
  InjuryPlayer,
} from "../../shared/api/injuries";

const ALWAYS_ELIGIBLE_STATUS: Record<string, string> = {
  "injured reserve": "On IR in the NFL.",
  "physically unable to perform": "On PUP in the NFL.",
  "non football injury": "On the NFI list.",
};

const ALWAYS_ELIGIBLE_INJURY: Record<string, string> = {
  ir: "On IR in the NFL.",
  pup: "On PUP in the NFL.",
};

const SETTING_ELIGIBILITY: Record<
  string,
  { key: string; line: string; blocked: string }
> = {
  out: { key: "reserve_allow_out", line: "Out this week.", blocked: "Out" },
  doubtful: {
    key: "reserve_allow_doubtful",
    line: "Doubtful this week.",
    blocked: "Doubtful",
  },
  sus: { key: "reserve_allow_sus", line: "Suspended.", blocked: "Suspended" },
  suspended: { key: "reserve_allow_sus", line: "Suspended.", blocked: "Suspended" },
  na: {
    key: "reserve_allow_na",
    line: "Not with a team.",
    blocked: "Not with a team",
  },
  dnr: { key: "reserve_allow_dnr", line: "Did not report.", blocked: "Did not report" },
  cov: { key: "reserve_allow_cov", line: "Inactive.", blocked: "Inactive" },
  covid: { key: "reserve_allow_cov", line: "Inactive.", blocked: "Inactive" },
  "covid-19": { key: "reserve_allow_cov", line: "Inactive.", blocked: "Inactive" },
};

const ACTION_ORDER: Record<InjuryActionKind, number> = {
  move_off_ir: 0,
  move_to_ir: 1,
  bench: 2,
  watch: 3,
};

const FULL_SUFFIX = " Your IR is full, so move someone off first.";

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
    injury: (player.injuryStatus ?? "").trim().toLowerCase(),
    status: (player.status ?? "").trim().toLowerCase(),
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
  return { eligible: false, line: null, blocked: null };
}

function outOrDoubtful(player: Player): "Out" | "Doubtful" | null {
  const injury = marks(player).injury;
  if (injury === "out") return "Out";
  if (injury === "doubtful") return "Doubtful";
  return null;
}

function playerName(player: Player | null, playerId: string): string {
  if (player?.fullName) return player.fullName;
  const combined = `${player?.firstName ?? ""} ${player?.lastName ?? ""}`.trim();
  if (combined) return combined;
  if (player?.position === "DEF" || /^[A-Za-z]+$/.test(playerId)) {
    return `${player?.team ?? playerId} DEF`;
  }
  return playerId;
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

function withoutPeriod(line: string): string {
  return line.endsWith(".") ? line.slice(0, -1) : line;
}

function moveOffReason(row: Eligibility): string {
  if (row.blocked) return `${row.blocked} isn't allowed on IR in this league.`;
  return "Healthy again but still on IR.";
}

function benchReason(player: Player, row: Eligibility): string {
  const watch = outOrDoubtful(player);
  if (watch) return `${watch} this week and in your lineup. Can't go on IR.`;
  const line = row.line ? withoutPeriod(row.line) : "Injured";
  return `${line} and in your lineup. Can't go on IR.`;
}

function watchReason(player: Player, row: Eligibility, taxi: boolean): string {
  if (taxi) {
    const line =
      row.line ?? (outOrDoubtful(player) ? `${outOrDoubtful(player)} this week.` : "");
    return line ? `${line} On your taxi squad.` : "On your taxi squad.";
  }
  const watch = outOrDoubtful(player);
  if (watch) return `${watch} this week. On your bench.`;
  return row.line ? `${row.line} On your bench.` : "On your bench.";
}

function rosterOrder(
  players: readonly string[],
  extra: readonly string[],
): Map<string, number> {
  const order = new Map<string, number>();
  let next = 0;
  for (const playerId of [...players, ...extra]) {
    if (!playerId || playerId === "0" || order.has(playerId)) continue;
    order.set(playerId, next);
    next += 1;
  }
  return order;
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
  const order = rosterOrder(players, [...reserve, ...taxi, ...starters]);
  const used = reserve.length;
  const irFull = slots > 0 && used >= slots;

  const actions: Array<InjuryAction & { order: number }> = [];
  const onIr: InjuryPlayer[] = [];

  const push = (
    action: InjuryActionKind,
    playerId: string,
    player: Player | null,
    reason: string,
  ) => {
    actions.push({
      ...toPlayer(playerId, player),
      action,
      reason,
      order: order.get(playerId) ?? actions.length,
    });
  };

  for (const playerId of reserve) {
    const player = input.catalog.get(playerId) ?? null;
    if (!player) {
      push("move_off_ir", playerId, null, "We can't match this player. Move him off IR.");
      continue;
    }
    const row = eligibility(player, input.settings);
    if (!row.eligible) {
      push("move_off_ir", playerId, player, moveOffReason(row));
      continue;
    }
    onIr.push(toPlayer(playerId, player));
  }

  const active = [
    ...starters
      .filter((playerId) => !reserveIds.has(playerId) && !taxiIds.has(playerId))
      .map((playerId) => ({ playerId, where: "start" as const })),
    ...bench.map((playerId) => ({ playerId, where: "bench" as const })),
  ];
  for (const { playerId, where } of active) {
    const player = input.catalog.get(playerId);
    if (!player) continue;
    const row = eligibility(player, input.settings);
    const soft = outOrDoubtful(player);
    if (row.eligible && slots > 0) {
      const reason = irFull ? `${row.line ?? ""}${FULL_SUFFIX}`.trim() : (row.line ?? "");
      push("move_to_ir", playerId, player, reason);
      continue;
    }
    if (where === "start" && ((soft && !row.eligible) || (slots === 0 && row.eligible))) {
      push("bench", playerId, player, benchReason(player, row));
      continue;
    }
    if (where === "bench" && ((soft && !row.eligible) || (slots === 0 && row.eligible))) {
      push("watch", playerId, player, watchReason(player, row, false));
    }
  }

  for (const playerId of taxi) {
    const player = input.catalog.get(playerId);
    if (!player) continue;
    const row = eligibility(player, input.settings);
    if (!outOrDoubtful(player) && !row.eligible) continue;
    push("watch", playerId, player, watchReason(player, row, true));
  }

  actions.sort(
    (a, b) => ACTION_ORDER[a.action] - ACTION_ORDER[b.action] || a.order - b.order,
  );
  const published = actions.map((row) => ({
    playerId: row.playerId,
    name: row.name,
    position: row.position,
    team: row.team,
    action: row.action,
    reason: row.reason,
  }));

  const attention = published.some(
    (row) =>
      row.action === "move_off_ir" ||
      row.action === "move_to_ir" ||
      row.action === "bench",
  );
  const watching = published.some((row) => row.action === "watch");
  const status = attention ? "needs_attention" : watching ? "watch" : "all_set";

  return {
    leagueId: input.leagueId,
    name: input.name,
    status,
    ir: { used, slots },
    actions: published,
    onIr,
  };
}
