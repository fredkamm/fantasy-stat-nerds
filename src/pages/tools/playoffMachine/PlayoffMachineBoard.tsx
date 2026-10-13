import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type {
  PlayoffMachineGame,
  PlayoffMachineResponse,
  PlayoffMachineTeam,
} from "../../../../shared/api/playoffMachine";
import { LeagueAvatar } from "../../../components/layout/LeagueAvatar";
import { ManagerAvatar } from "../../../components/league/ManagerAvatar";
import { LeaguePicker } from "../../../components/tools/LeaguePicker";
import { Badge } from "../../../components/ui/Badge";
import { LoadingState } from "../../../components/ui/LoadingState";
import { cn } from "../../../lib/cn";
import { effectiveMedian, medianCap, nextMedianCall, type MedianCall } from "./median";
import { gameKey, medianKey, playoffStatus, projectStandings } from "./standings";

type PickerLeague = PlayoffMachineResponse["leagues"][number] & { status: "league" };

type LeaguePicks = {
  winners: Record<string, number>;
  median: Record<string, MedianCall>;
};

const EMPTY_PICKS: LeaguePicks = { winners: {}, median: {} };

function recordLabel(team: PlayoffMachineTeam, showTies: boolean): string {
  const base = `${team.wins}-${team.losses}`;
  return showTies ? `${base}-${team.ties}` : base;
}

function weekMedianCounts(
  median: Readonly<Record<string, MedianCall>>,
  week: number,
): { above: number; below: number } {
  let above = 0;
  let below = 0;
  const prefix = `${week}:`;
  for (const [key, call] of Object.entries(median)) {
    if (!key.startsWith(prefix)) continue;
    if (call === "above") above += 1;
    else below += 1;
  }
  return { above, below };
}

export function PlayoffMachineBoard({
  data,
  pending = false,
  onSelect,
}: {
  data: PlayoffMachineResponse;
  pending?: boolean;
  onSelect: (leagueId: string) => void;
}) {
  const [picksByLeague, setPicksByLeague] = useState<Record<string, LeaguePicks>>({});
  const [weekByLeague, setWeekByLeague] = useState<Record<string, number>>({});
  const leagueId = data.leagueId ?? "";
  const picks = picksByLeague[leagueId] ?? EMPTY_PICKS;
  const storedWeek = weekByLeague[leagueId];
  const week =
    storedWeek != null && data.weeks.includes(storedWeek) ? storedWeek : data.weeks[0];
  const ready = data.status === "ready" && week != null && !pending;
  const cap = medianCap(data.teams.length);
  const teamsById = useMemo(() => {
    const map = new Map<number, PlayoffMachineTeam>();
    for (const team of data.teams) map.set(team.rosterId, team);
    return map;
  }, [data.teams]);
  const medianCalls = useMemo(
    () =>
      data.median
        ? effectiveMedian(picks.median, data.games, data.weeks, cap)
        : picks.median,
    [cap, data.games, data.median, data.weeks, picks.median],
  );
  const standings = useMemo(
    () => projectStandings(data.teams, data.games, picks.winners, medianCalls),
    [data.games, data.teams, medianCalls, picks.winners],
  );
  const status = useMemo(
    () =>
      playoffStatus(
        data.teams,
        data.games,
        picks.winners,
        medianCalls,
        data.median,
        data.weeks,
        data.playoffTeams,
      ),
    [
      data.games,
      data.median,
      data.playoffTeams,
      data.teams,
      data.weeks,
      medianCalls,
      picks.winners,
    ],
  );
  const showTies = standings.some((team) => team.ties > 0);
  const weekGames = data.games.filter((game) => game.week === week);
  const pickedCount = weekGames.filter(
    (game) => picks.winners[gameKey(game)] != null,
  ).length;
  const pickerLeagues: PickerLeague[] = data.leagues.map((league) => ({
    ...league,
    status: "league",
  }));

  function setWeek(next: number) {
    if (!leagueId) return;
    setWeekByLeague((current) => ({ ...current, [leagueId]: next }));
  }

  function toggleWinner(game: PlayoffMachineGame, rosterId: number) {
    if (!leagueId) return;
    const key = gameKey(game);
    setPicksByLeague((current) => {
      const league = current[leagueId] ?? EMPTY_PICKS;
      const winners = { ...league.winners };
      if (winners[key] === rosterId) delete winners[key];
      else winners[key] = rosterId;
      return { ...current, [leagueId]: { ...league, winners } };
    });
  }

  function clearPicks() {
    if (!leagueId) return;
    setPicksByLeague((current) => {
      if (!current[leagueId]) return current;
      const next = { ...current };
      delete next[leagueId];
      return next;
    });
  }

  const canClear =
    Object.keys(picks.winners).length > 0 || Object.keys(picks.median).length > 0;

  function cycleMedian(rosterId: number) {
    if (!leagueId || week == null) return;
    const key = medianKey(week, rosterId);
    setPicksByLeague((current) => {
      const league = current[leagueId] ?? EMPTY_PICKS;
      const counts = weekMedianCounts(league.median, week);
      const next = nextMedianCall(
        league.median[key] ?? null,
        counts.above,
        counts.below,
        cap,
      );
      const median = { ...league.median };
      if (next == null) delete median[key];
      else median[key] = next;
      return { ...current, [leagueId]: { ...league, median } };
    });
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        ready && "lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8",
      )}
    >
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="min-w-0 md:w-80 md:shrink-0">
            <LeaguePicker
              flat
              leagues={pickerLeagues}
              groups={[{ status: "league", title: "Leagues" }]}
              priority={["league"]}
              mark={() => null}
              leading={(league) => (
                <LeagueAvatar name={league.name} url={league.avatarUrl} size={30} />
              )}
              onSelect={onSelect}
            >
              {() => null}
            </LeaguePicker>
          </div>
          {ready ? (
            <div className="flex flex-1 justify-center">
              <WeekSwitcher
                week={week}
                weeks={data.weeks}
                picked={pickedCount}
                total={weekGames.length}
                onChange={setWeek}
              />
            </div>
          ) : null}
        </div>

        {pending ? (
          <LoadingState label="Loading league" />
        ) : ready ? (
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
                Pick the winners
              </h2>
              {canClear ? (
                <button
                  type="button"
                  className="text-xs font-bold text-(--accent)"
                  onClick={clearPicks}
                >
                  Reset picks
                </button>
              ) : null}
            </div>
            <div className="space-y-2">
              {weekGames.map((game) => (
                <GameRow
                  key={gameKey(game)}
                  game={game}
                  home={teamsById.get(game.homeRosterId)}
                  away={teamsById.get(game.awayRosterId)}
                  winnerId={picks.winners[gameKey(game)] ?? null}
                  medianOn={data.median}
                  median={medianCalls}
                  storedMedian={picks.median}
                  week={week}
                  onPick={(rosterId) => toggleWinner(game, rosterId)}
                  onMedian={cycleMedian}
                />
              ))}
            </div>
            <p className="pt-1 text-sm text-(--text-secondary)">
              Tap a team to pick the winner. Tap Med once for above the median, twice for
              below. Once one side is full, the rest fill in for you.
            </p>
          </section>
        ) : (
          <p className="text-sm text-(--text-secondary)">{data.message}</p>
        )}
      </div>

      {ready ? (
        <Standings
          rows={standings}
          showTies={showTies}
          playoffTeams={data.playoffTeams}
          status={status}
        />
      ) : null}
    </div>
  );
}

function WeekSwitcher({
  week,
  weeks,
  picked,
  total,
  onChange,
}: {
  week: number;
  weeks: number[];
  picked: number;
  total: number;
  onChange: (week: number) => void;
}) {
  const index = weeks.indexOf(week);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Previous week"
        disabled={index <= 0}
        className="inline-flex size-9 items-center justify-center rounded-full border border-(--border) bg-(--surface) text-(--text-primary) disabled:opacity-40"
        onClick={() => onChange(weeks[index - 1]!)}
      >
        <ChevronLeft aria-hidden className="size-4" />
      </button>
      <div className="min-w-36 text-center">
        <p className="font-display text-base font-semibold tracking-tight">Week {week}</p>
        <p className="text-xs text-(--text-secondary)">
          {picked} of {total} games picked
        </p>
      </div>
      <button
        type="button"
        aria-label="Next week"
        disabled={index < 0 || index >= weeks.length - 1}
        className="inline-flex size-9 items-center justify-center rounded-full border border-(--border) bg-(--surface) text-(--text-primary) disabled:opacity-40"
        onClick={() => onChange(weeks[index + 1]!)}
      >
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function GameRow({
  game,
  home,
  away,
  winnerId,
  medianOn,
  median,
  storedMedian,
  week,
  onPick,
  onMedian,
}: {
  game: PlayoffMachineGame;
  home: PlayoffMachineTeam | undefined;
  away: PlayoffMachineTeam | undefined;
  winnerId: number | null;
  medianOn: boolean;
  median: Readonly<Record<string, MedianCall>>;
  storedMedian: Readonly<Record<string, MedianCall>>;
  week: number;
  onPick: (rosterId: number) => void;
  onMedian: (rosterId: number) => void;
}) {
  const homeKey = medianKey(week, game.homeRosterId);
  const awayKey = medianKey(week, game.awayRosterId);
  return (
    <div className="flex overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
      <TeamSide
        team={home}
        rosterId={game.homeRosterId}
        picked={winnerId === game.homeRosterId}
        dimmed={winnerId != null && winnerId !== game.homeRosterId}
        medianOn={medianOn}
        call={median[homeKey] ?? null}
        implied={storedMedian[homeKey] == null && median[homeKey] != null}
        onPick={onPick}
        onMedian={onMedian}
      />
      <div className="flex w-9 shrink-0 items-center justify-center text-xs font-medium text-(--text-secondary)">
        vs
      </div>
      <TeamSide
        team={away}
        rosterId={game.awayRosterId}
        picked={winnerId === game.awayRosterId}
        dimmed={winnerId != null && winnerId !== game.awayRosterId}
        medianOn={medianOn}
        call={median[awayKey] ?? null}
        implied={storedMedian[awayKey] == null && median[awayKey] != null}
        onPick={onPick}
        onMedian={onMedian}
      />
    </div>
  );
}

function TeamSide({
  team,
  rosterId,
  picked,
  dimmed,
  medianOn,
  call,
  implied,
  onPick,
  onMedian,
}: {
  team: PlayoffMachineTeam | undefined;
  rosterId: number;
  picked: boolean;
  dimmed: boolean;
  medianOn: boolean;
  call: MedianCall | null;
  implied: boolean;
  onPick: (rosterId: number) => void;
  onMedian: (rosterId: number) => void;
}) {
  const name = team?.name ?? "—";
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-1 pr-2",
        picked && "bg-(--accent) text-(--accent-contrast)",
        dimmed && "text-(--text-secondary)",
      )}
    >
      <button
        type="button"
        className="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-2.5 text-left"
        aria-pressed={picked}
        onClick={() => onPick(rosterId)}
      >
        <ManagerAvatar
          url={team?.avatarUrl}
          displayName={team?.displayName ?? name}
          username={team?.username ?? null}
          size="xs"
        />
        <span className="truncate text-sm font-semibold">{name}</span>
      </button>
      {medianOn ? (
        <button
          type="button"
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
            call === "above" && "bg-(--success) text-(--accent-contrast)",
            call === "below" && "bg-(--danger) text-white",
            implied && "opacity-60",
            call == null && "border border-(--border) text-(--text-secondary)",
            call == null &&
              picked &&
              "border-transparent bg-black/15 text-(--accent-contrast)",
          )}
          aria-disabled={implied || undefined}
          aria-label={
            implied && call === "below"
              ? "Below the median (filled in)"
              : implied && call === "above"
                ? "Above the median (filled in)"
                : call === "above"
                  ? "Above the median"
                  : call === "below"
                    ? "Below the median"
                    : "Median, not set"
          }
          onClick={() => {
            if (implied) return;
            onMedian(rosterId);
          }}
        >
          Med
        </button>
      ) : null}
    </div>
  );
}

function Standings({
  rows,
  showTies,
  playoffTeams,
  status,
}: {
  rows: PlayoffMachineTeam[];
  showTies: boolean;
  playoffTeams: number | null;
  status: Map<number, "clinched" | "eliminated">;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
      <h2 className="px-3 pt-3 text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
        Standings with your picks
      </h2>
      <div className="flex items-center gap-3 px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-(--text-secondary) uppercase">
        <span className="w-5">#</span>
        <span className="min-w-0 flex-1">Team</span>
        <span>{showTies ? "W-L-T" : "W-L"}</span>
      </div>
      <ol>
        {rows.map((team, index) => {
          const rank = index + 1;
          const line =
            playoffTeams != null && rank === playoffTeams && rank < rows.length;
          return (
            <li key={team.rosterId}>
              <div className="flex items-center gap-3 px-3 py-2">
                <span className="w-5 text-sm text-(--text-secondary) tabular-nums">
                  {rank}
                </span>
                <ManagerAvatar
                  url={team.avatarUrl}
                  displayName={team.displayName ?? team.name}
                  username={team.username}
                  size="xs"
                />
                <span
                  className="min-w-0 flex-1 text-sm font-medium wrap-break-word"
                  title={team.name}
                >
                  {team.name}
                </span>
                {status.get(team.rosterId) === "clinched" ? (
                  <Badge tone="success">Clinched</Badge>
                ) : status.get(team.rosterId) === "eliminated" ? (
                  <Badge tone="neutral">Out</Badge>
                ) : null}
                <span className="text-sm font-semibold tabular-nums">
                  {recordLabel(team, showTies)}
                </span>
              </div>
              {line ? (
                <div className="flex items-center gap-3 px-3 py-1">
                  <span className="h-px flex-1 border-t border-dashed border-(--accent)" />
                  <span className="text-[11px] font-semibold tracking-wide text-(--accent) uppercase">
                    Playoff line
                  </span>
                  <span className="h-px flex-1 border-t border-dashed border-(--accent)" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {status.size > 0 ? (
        <p className="px-3 py-2.5 text-xs text-(--text-secondary)">
          Clinched and Out count every game and median call you haven't picked.
        </p>
      ) : null}
    </section>
  );
}
