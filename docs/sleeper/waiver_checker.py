"""
Title: Waiver Checker
Description: Suggests free-agent adds from projection, roster need, recent usage, dual trending, and FAAB bids tuned by leaguemate history.
Usage: python waiver_checker.py
"""

import sys
import urllib.error
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    DIM,
    GREEN,
    MAGENTA,
    ORANGE,
    RED,
    RESET,
    SKILL_POSITIONS,
    USERNAME,
    YELLOW,
    bench_ids,
    colorize,
    configure_stdout,
    faab_budget_info,
    faab_market_factor,
    find_roster,
    format_points,
    is_dynasty,
    is_qb,
    is_unplayable,
    league_is_superflex,
    leagues_for_rosters,
    load_bootstrap,
    load_faab_histories,
    load_league_data,
    load_players,
    load_projections,
    load_recent_week_stats,
    load_research,
    load_season_stats,
    load_trending,
    open_roster_slots,
    pad,
    planning_week,
    player_name,
    player_positions,
    player_team,
    position_demand,
    projected_points,
    rostered_ids,
    starting_slots,
    suggest_faab_bid,
    visible_len,
)

MAX_ADDS = 5
RANK_W, POS_W, TEAM_W, NAME_W = 3, 5, 5, 22
OWN_W, PROJ_W, PPG_W, BID_W = 6, 7, 6, 5
TRENDING_LIMIT = 100
TREND_SHORT_HOURS, TREND_LONG_HOURS = 24, 72
USAGE_LOOKBACK = 3
SEARCH_RANK_KEEP = 400
MIN_PROJ_KEEP = 3.0
WEIGHTS = {
    "snap": 0.36,
    "proj": 0.34,
    "need": 0.14,
    "usage": 0.14,
    "trend72": 0.12,
    "trend24": 0.08,
    "rank": 0.12,
    "owned": 0.12,
    "ppg": 0.10,
}
SF_QB_BONUS = 0.2
DASH = "—"


def season_has_ppg(season_stats):
    return any(
        isinstance(row, dict) and (row.get("gp") or row.get("pts_ppr"))
        for row in season_stats.values()
    )


def season_ppg(player_id, player, season_stats, scoring):
    row = season_stats.get(player_id) or {}
    games = row.get("gp") or row.get("gms_active")
    if not games:
        return None
    points = projected_points(player_id, player, {player_id: row}, scoring)
    if points is None:
        points = row.get("pts_ppr")
    if points is None:
        return None
    return points / games


def search_rank(player):
    rank = player.get("search_rank")
    if not isinstance(rank, (int, float)) or rank <= 0:
        return None
    return rank


def week_usage(row, position):
    if not isinstance(row, dict):
        return 0.0
    if position == "QB":
        return float(row.get("pass_att") or 0)
    if position == "RB":
        return float(row.get("rush_att") or 0) + 0.5 * float(row.get("rec_tgt") or 0)
    if position in {"WR", "TE"}:
        return float(row.get("rec_tgt") or 0)
    return 0.0


def snap_pct(row):
    """Offensive snaps divided by team offensive snaps for one week."""
    if not isinstance(row, dict):
        return None
    team = row.get("tm_off_snp")
    if not isinstance(team, (int, float)) or team <= 0:
        return None
    snaps = row.get("off_snp")
    if not isinstance(snaps, (int, float)):
        snaps = 0.0
    return max(0.0, min(1.0, snaps / team))


def snap_role(entry):
    """Snap share used for scoring. A role with no usable projection counts less."""
    snap = entry.get("snap")
    if not isinstance(snap, (int, float)):
        return None
    proj = entry.get("proj")
    if not isinstance(proj, (int, float)) or proj < MIN_PROJ_KEEP:
        return snap * 0.25
    return snap


def recent_snap_pct(player_id, recent_stats):
    """Snap share from the latest completed week that has snap counts."""
    if not recent_stats:
        return None
    for week in sorted(recent_stats, reverse=True):
        row = (recent_stats.get(week) or {}).get(player_id)
        pct = snap_pct(row)
        if pct is not None:
            return pct
    return None


def recent_usage(player_id, player, recent_stats):
    """Average opportunity over recent completed weeks (targets / carries)."""
    if not recent_stats:
        return None
    position = player.get("position")
    if position not in SKILL_POSITIONS:
        return None
    samples = []
    for week_stats in recent_stats.values():
        row = (week_stats or {}).get(player_id)
        if not row:
            continue
        samples.append(week_usage(row, position))
    if not samples:
        return None
    return sum(samples) / len(samples)


def roster_need_by_position(league, roster, players, projections, scoring):
    """Map position -> need 0..1 (1 = thinnest / most needed)."""
    demand = position_demand(league)
    supply = defaultdict(list)

    for player_id in roster.get("players") or []:
        if not player_id or player_id == "0":
            continue
        player = players.get(player_id) or {}
        pos = player.get("position")
        if pos not in SKILL_POSITIONS:
            continue
        if is_unplayable(player):
            points = 0.0
        else:
            points = projected_points(player_id, player, projections, scoring) or 0.0
        supply[pos].append(points)

    coverage = {}
    for pos in SKILL_POSITIONS:
        ranked = sorted(supply.get(pos) or [], reverse=True)
        slots = max(1.0, demand.get(pos, 0.5))
        take = max(1, int(round(slots)))
        starter_cov = sum(ranked[:take])
        bench_cov = sum(ranked[take:take + 2]) * 0.35
        coverage[pos] = starter_cov + bench_cov

    positions = list(SKILL_POSITIONS)
    scaled = minmax([coverage[pos] for pos in positions], reverse=True)
    return {pos: scaled[index] for index, pos in enumerate(positions)}


def active_weights(use_ppg, use_owned, use_usage, use_snap):
    weights = dict(WEIGHTS)
    if not use_ppg:
        weights.pop("ppg", None)
    if not use_owned:
        weights.pop("owned", None)
    if not use_usage:
        weights.pop("usage", None)
    if not use_snap:
        weights.pop("snap", None)
    total = sum(weights.values()) or 1.0
    return {key: value / total for key, value in weights.items()}


def minmax(values, reverse=False):
    present = [value for value in values if value is not None]
    if not present:
        return [0.0] * len(values)
    low, high = min(present), max(present)
    if high == low:
        return [1.0 if value is not None else 0.0 for value in values]
    scaled = []
    for value in values:
        if value is None:
            scaled.append(0.0)
            continue
        score = (value - low) / (high - low)
        scaled.append(1.0 - score if reverse else score)
    return scaled


def minmax_by_position(entries, key):
    """Scale one stat inside each position so roles compare to their peers."""
    grouped = defaultdict(list)
    for index, entry in enumerate(entries):
        position = (entry.get("player") or {}).get("position") or "?"
        grouped[position].append(index)
    scaled = [0.0] * len(entries)
    for indexes in grouped.values():
        local = minmax([entries[index].get(key) for index in indexes])
        for index, score in zip(indexes, local):
            scaled[index] = score
    return scaled


def build_entry(player_id, player, ctx, points=None, need=0.0):
    if points is None:
        points = projected_points(player_id, player, ctx["projections"], ctx["scoring"])
    return {
        "player_id": player_id,
        "player": player,
        "proj": points,
        "trend24": ctx["trending24"].get(player_id) or 0,
        "trend72": ctx["trending72"].get(player_id) or 0,
        "rank": search_rank(player),
        "owned": (
            ctx["owned_map"].get(player_id)
            if ctx.get("use_owned")
            and isinstance(ctx["owned_map"].get(player_id), (int, float))
            else None
        ),
        "ppg": (
            season_ppg(player_id, player, ctx["season_stats"], ctx["scoring"])
            if ctx["use_ppg"]
            else None
        ),
        "usage": recent_usage(player_id, player, ctx.get("recent_stats") or {}),
        "snap": recent_snap_pct(player_id, ctx.get("recent_stats") or {}),
        "need": need,
    }


def score_entries(entries, use_ppg, use_owned, use_usage, use_snap, superflex=False):
    weights = active_weights(use_ppg, use_owned, use_usage, use_snap)
    n = len(entries)
    scaled = {
        "proj": minmax([entry["proj"] for entry in entries]),
        "need": minmax([entry.get("need") for entry in entries]),
        "usage": minmax([entry.get("usage") for entry in entries]),
        "snap": minmax_by_position(
            [{**entry, "snap": snap_role(entry)} for entry in entries],
            "snap",
        ) if use_snap else [0.0] * n,
        "trend72": minmax([entry["trend72"] for entry in entries]),
        "trend24": minmax([entry["trend24"] for entry in entries]),
        "rank": minmax([entry["rank"] for entry in entries], reverse=True),
        "owned": (
            minmax([entry["owned"] for entry in entries]) if use_owned else [0.0] * n
        ),
        "ppg": minmax([entry["ppg"] for entry in entries]) if use_ppg else [0.0] * n,
    }
    scored = []
    for index, entry in enumerate(entries):
        item = dict(entry)
        item["score"] = sum(weights.get(key, 0) * scaled[key][index] for key in scaled)
        if superflex and is_qb(item["player"]):
            item["score"] += SF_QB_BONUS
        scored.append(item)
    scored.sort(
        key=lambda item: (
            -item["score"],
            player_name(item["player"], item["player_id"]),
        )
    )
    return scored


def keep_available(player_id, player, taken, points, trend24, trend72):
    if player_id in taken or not isinstance(player, dict):
        return False
    if not (player_positions(player) & SKILL_POSITIONS) or is_unplayable(player):
        return False
    trending = (trend24 or 0) + (trend72 or 0)
    if not trending and points is None:
        return False
    if not trending and points < MIN_PROJ_KEEP:
        rank = search_rank(player)
        if rank is None or rank > SEARCH_RANK_KEEP:
            return False
    return True


DEFENSIVE_SLOTS = frozenset({"DL", "LB", "DB", "IDP_FLEX", "DE", "DT", "CB", "S"})


def offense_for_skill_only_league(player, roster_positions):
    """Two-way players (DB/WR) rank as offense when the league has no IDP slots."""
    if set(roster_positions or []) & DEFENSIVE_SLOTS:
        return player
    if player.get("position") in SKILL_POSITIONS:
        return player
    offense = next(
        (pos for pos in (player.get("fantasy_positions") or []) if pos in SKILL_POSITIONS),
        None,
    )
    if not offense:
        return player
    patched = dict(player)
    patched["position"] = offense
    return patched


def available_entries(rosters, players, ctx, need_by_pos):
    taken = rostered_ids(rosters)
    roster_positions = ctx.get("roster_positions") or []
    entries = []
    for player_id, player in players.items():
        if player_id in taken or not isinstance(player, dict):
            continue
        player = offense_for_skill_only_league(player, roster_positions)
        points = projected_points(player_id, player, ctx["projections"], ctx["scoring"])
        trend24 = ctx["trending24"].get(player_id) or 0
        trend72 = ctx["trending72"].get(player_id) or 0
        if not keep_available(player_id, player, taken, points, trend24, trend72):
            continue
        pos = player.get("position") or "?"
        need = need_by_pos.get(pos, 0.0)
        # Don't let positional need alone elevate near-zero projection streamers.
        if points is None or points < MIN_PROJ_KEEP:
            need *= 0.25
        entries.append(build_entry(player_id, player, ctx, points=points, need=need))
    return entries


def format_owned(value, *, muted=False):
    if not isinstance(value, (int, float)):
        return DASH if muted else colorize(DIM, DASH)
    if value >= 10:
        text = f"{value:.0f}%"
    elif value <= 0:
        return "0%" if muted else colorize(DIM, "0%")
    else:
        text = f"{value:.1f}%"
    return text


def format_proj(points, color=None):
    text = format_points(points)
    if not text:
        return colorize(DIM, DASH)
    return colorize(color, text) if color else text


def format_bid(value):
    return f"${value}" if value is not None else ""


def table_line(cells, use_ppg, use_owned, use_faab):
    line = (
        f"  {pad(cells['rank'], RANK_W)}"
        f"{pad(cells['pos'], POS_W)}"
        f"{pad(cells['tm'], TEAM_W)}"
        f"{pad(cells['name'], NAME_W)}"
        f"{pad(cells['proj'], PROJ_W, '>')}"
    )
    if use_ppg:
        line += pad(cells.get("ppg") or "", PPG_W, ">")
    if use_owned:
        line += pad(cells.get("own") or "", OWN_W, ">")
    if use_faab:
        line += pad(cells.get("bid") or "", BID_W, ">")
    return line


def header_row(use_ppg, use_owned, use_faab):
    return colorize(DIM, table_line(
        {
            "rank": "",
            "pos": "POS",
            "tm": "TM",
            "name": "NAME",
            "proj": "PROJ",
            "ppg": "PPG",
            "own": "OWN",
            "bid": "BID",
        },
        use_ppg,
        use_owned,
        use_faab,
    ))


def player_row(
    entry,
    use_ppg,
    use_owned,
    use_faab,
    *,
    rank="",
    proj_color=None,
    muted=False,
):
    player = entry["player"]
    if muted:
        proj_text = format_points(entry["proj"]) or DASH
        ppg_text = (format_points(entry["ppg"]) or DASH) if use_ppg else ""
        own_text = format_owned(entry.get("owned"), muted=True)
        team_text = player_team(player) or DASH
    else:
        proj_text = format_proj(entry["proj"], proj_color)
        ppg_text = format_proj(entry["ppg"]) if use_ppg else ""
        own_text = format_owned(entry.get("owned"))
        team_text = player_team(player) or colorize(DIM, DASH)
    line = table_line(
        {
            "rank": rank,
            "pos": player.get("position") or "?",
            "tm": team_text,
            "name": player_name(player, entry["player_id"]),
            "proj": proj_text,
            "ppg": ppg_text,
            "own": own_text,
            "bid": format_bid(entry.get("bid")),
        },
        use_ppg,
        use_owned,
        use_faab,
    )
    return colorize(DIM, line) if muted else line


def divider_row(use_ppg, use_owned, use_faab):
    return colorize(
        DIM,
        "  " + "─" * (visible_len(header_row(use_ppg, use_owned, use_faab)) - 2),
    )


def entry_pos(entry):
    return (entry.get("player") or {}).get("position") or "?"


def within_reason(add, drop, cushion=3.0):
    """True if dropping `drop` for `add` isn't a clear downgrade."""
    add_proj = add.get("proj")
    drop_proj = drop.get("proj")
    if isinstance(add_proj, (int, float)) and isinstance(drop_proj, (int, float)):
        return drop_proj <= add_proj + cushion
    if drop_proj is None:
        return True
    if add_proj is None and isinstance(drop_proj, (int, float)):
        return drop_proj <= cushion
    return (add.get("score") or 0) + 0.05 >= (drop.get("score") or 0)


def is_drop_protected(entry, superflex=False):
    """Hold real assets. Start/bench doesn't matter — ownership/value does.

    Out this week alone is not a reason to cut (Darnold stays via OWN%).
    """
    player = entry.get("player") or {}
    owned = entry.get("owned")

    if isinstance(owned, (int, float)):
        if owned >= 25:
            return True
        if is_qb(player) and owned >= 18:
            return True
        if not is_qb(player) and owned >= 20:
            return True
        return False

    # No OWN data (dynasty): protect QBs hard in SF; else top search ranks.
    if is_qb(player) and superflex:
        return True
    rank = search_rank(player)
    if rank is not None and rank <= 120:
        return True
    if is_qb(player) and rank is not None and rank <= 250:
        return True
    return False


def drop_sort_key(entry, bench_ids_set=None):
    """Worst / safest cut first. Soft-prefer bench over starters as a tiebreak."""
    bench_ids_set = bench_ids_set or set()
    proj = entry.get("proj")
    owned = entry.get("owned")
    rank = search_rank(entry.get("player") or {})
    on_bench = 0 if entry["player_id"] in bench_ids_set else 1
    return (
        proj is not None,
        proj if proj is not None else 0.0,
        owned if isinstance(owned, (int, float)) else 12.0,
        on_bench,
        -(rank if rank is not None else 9999),
        entry.get("score") or 0.0,
    )


def pick_drop(
    add,
    roster_entries,
    bench_ids_set,
    roster_full,
    exclude_ids=None,
    superflex=False,
):
    """Prefer weak same-pos bodies, then any weak roster spot.

    Start vs bench is only a soft preference — low-owned starters can be cut.
    High-owned / real SF assets stay protected (e.g. Darnold at ~40% OWN).
    """
    if not roster_full or not roster_entries:
        return None

    skip = set(exclude_ids or ())
    pool = [
        entry for entry in roster_entries
        if entry["player_id"] not in skip
        and not is_drop_protected(entry, superflex=superflex)
    ]
    if not pool:
        return None

    add_pos = entry_pos(add)
    same = [entry for entry in pool if entry_pos(entry) == add_pos]
    key = lambda entry: drop_sort_key(entry, bench_ids_set)

    # 1) Same-pos swap (bench preferred via sort, starters allowed).
    if same:
        cands = [entry for entry in same if within_reason(add, entry)]
        if cands:
            return min(cands, key=key)
        return min(same, key=key)

    # 2) Weakest unprotected body anywhere on the roster.
    return min(pool, key=key)


def pick_drops(
    add,
    roster_entries,
    bench_ids_set,
    roster_full,
    limit=2,
    superflex=False,
):
    """Primary drop plus one alternate (if available)."""
    picks = []
    exclude = set()
    for _ in range(limit):
        drop = pick_drop(
            add,
            roster_entries,
            bench_ids_set,
            roster_full,
            exclude_ids=exclude,
            superflex=superflex,
        )
        if not drop:
            break
        picks.append(drop)
        exclude.add(drop["player_id"])
    return picks


def unique_drops(adds, drops_needed):
    """Drop suggestions for the league — tied to the top add (primary + alt)."""
    if not adds:
        return []
    return list(drops_needed.get(adds[0]["player_id"]) or [])


def take_top(ranked, n=MAX_ADDS, max_per_pos=2):
    picked = []
    overflow = []
    counts = {}
    for entry in ranked:
        pos = entry["player"].get("position") or "?"
        if counts.get(pos, 0) < max_per_pos:
            picked.append(entry)
            counts[pos] = counts.get(pos, 0) + 1
        else:
            overflow.append(entry)
        if len(picked) >= n:
            return picked
    for entry in overflow:
        picked.append(entry)
        if len(picked) >= n:
            break
    return picked


def display(week, use_ppg, reports):
    week_label = f"Week {week}" if week else "No NFL week"

    print(f"\n{BOLD}WAIVER CHECKER{RESET}")
    print("═" * 60)
    print(f"User:     {USERNAME}")
    print(f"Week:     {week_label}")
    print()

    for name, adds, drops_needed, use_owned, faab, open_spots in reports:
        use_faab = faab is not None
        title = f"{MAGENTA}{BOLD}{name}{RESET}"
        if faab is not None:
            title += f"  {colorize(DIM, f'FAAB ${faab}')}"
        print(title)
        if not adds:
            print(f"  {YELLOW}No available names worth listing.{RESET}")
        else:
            print(header_row(use_ppg, use_owned, use_faab))
            for number, add in enumerate(adds, start=1):
                print(player_row(
                    add,
                    use_ppg,
                    use_owned,
                    use_faab,
                    rank=str(number),
                    proj_color=GREEN,
                ))
            print(divider_row(use_ppg, use_owned, use_faab))
            if open_spots > 0:
                if open_spots == 1:
                    note = "open roster spot — no drop needed"
                else:
                    note = f"{open_spots} open roster spots — no drop needed"
                print(f"  {colorize(DIM, note)}")
            else:
                drops = unique_drops(adds, drops_needed)
                if drops:
                    print(f"  {colorize(ORANGE, 'drop')}")
                    for index, drop in enumerate(drops):
                        print(player_row(
                            drop,
                            use_ppg,
                            use_owned,
                            False,
                            proj_color=ORANGE,
                            muted=index > 0,
                        ))
        print()

    print("═" * 60)
    print()


def evaluate_league(league, rosters, user_id, players, ctx, faab_history=None):
    ctx = dict(ctx)
    ctx["scoring"] = league.get("scoring_settings") or {}
    ctx["roster_positions"] = league.get("roster_positions") or []
    roster = find_roster(rosters, user_id)
    if not roster:
        return [], {}, None, 0

    need_by_pos = roster_need_by_position(
        league,
        roster,
        players,
        ctx["projections"],
        ctx["scoring"],
    )
    fa_entries = available_entries(rosters, players, ctx, need_by_pos)

    slots = starting_slots(league, roster)
    starter_ids = {
        player_id
        for _, player_id in slots
        if player_id and player_id != "0"
    }
    bench_id_list = bench_ids(roster, starter_ids)
    bench_ids_set = set(bench_id_list)

    roster_entries = []
    for player_id in list(starter_ids) + bench_id_list:
        player = players.get(player_id)
        if not player:
            continue
        pos = player.get("position") or "?"
        if pos not in SKILL_POSITIONS:
            continue
        roster_entries.append(
            build_entry(
                player_id,
                player,
                ctx,
                need=need_by_pos.get(pos, 0.0),
            )
        )

    use_usage = bool(ctx.get("recent_stats"))
    use_snap = any(entry.get("snap") is not None for entry in fa_entries + roster_entries)
    pool = score_entries(
        fa_entries + roster_entries,
        ctx["use_ppg"],
        ctx["use_owned"],
        use_usage,
        use_snap,
        superflex=league_is_superflex(league),
    )
    fa_ids = {entry["player_id"] for entry in fa_entries}
    roster_ids = {entry["player_id"] for entry in roster_entries}
    fa_ranked = take_top([entry for entry in pool if entry["player_id"] in fa_ids])
    roster_ranked = [entry for entry in pool if entry["player_id"] in roster_ids]
    # Keep scored values on roster entries used for drop decisions.
    roster_by_id = {entry["player_id"]: entry for entry in roster_ranked}

    budget, remaining = faab_budget_info(league, roster)
    if remaining is not None:
        market = faab_market_factor(faab_history, my_user_id=user_id)
        for index, entry in enumerate(fa_ranked):
            entry["bid"] = suggest_faab_bid(
                entry, remaining, budget, index, market_factor=market
            )

    drops = {}
    open_spots = open_roster_slots(league, roster)
    if open_spots == 0:
        roster_list = list(roster_by_id.values())
        superflex = league_is_superflex(league)
        for add in fa_ranked:
            picks = pick_drops(
                add,
                roster_list,
                bench_ids_set,
                True,
                limit=2,
                superflex=superflex,
            )
            if picks:
                drops[add["player_id"]] = picks
    return fa_ranked, drops, remaining, open_spots


def load_inputs(season, week, state, leagues, need_owned):
    with ThreadPoolExecutor(max_workers=12) as pool:
        jobs = {
            "players": pool.submit(load_players),
            "projections": pool.submit(load_projections, season, week),
            "trending24": pool.submit(
                load_trending, TREND_SHORT_HOURS, TRENDING_LIMIT
            ),
            "trending72": pool.submit(
                load_trending, TREND_LONG_HOURS, TRENDING_LIMIT
            ),
            "season_stats": pool.submit(load_season_stats, season, state),
            "recent_stats": pool.submit(
                load_recent_week_stats, season, week, USAGE_LOOKBACK
            ),
            "rosters": pool.submit(load_league_data, leagues),
            "faab_histories": pool.submit(load_faab_histories, leagues),
        }
        if need_owned:
            jobs["owned_map"] = pool.submit(
                load_research, season, week, state.get("season_type")
            )
        data = {key: future.result() for key, future in jobs.items()}
        data.setdefault("owned_map", {})
        data.setdefault("faab_histories", {})
        return data


def main():
    configure_stdout()
    print(f"\n{DIM}Checking waivers for {USERNAME}...{RESET}")

    try:
        state, user, leagues = load_bootstrap()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not reach Sleeper: {error}{RESET}")
        return

    if not user or not user.get("user_id"):
        print(f"\n{RED}Sleeper user {USERNAME} not found.{RESET}")
        return

    user_id = user["user_id"]
    season = state.get("league_season") or state.get("season")
    week = planning_week(state)

    if not leagues:
        print(f"\n{YELLOW}No NFL leagues for {season}.{RESET}")
        return

    active = leagues_for_rosters(leagues)
    skipped = len(leagues) - len(active)
    need_owned = any(not is_dynasty(league) for league in active)

    print(
        f"{DIM}Loading live players, projections, trending, usage, "
        f"rosters, and FAAB history...{RESET}"
    )
    try:
        data = load_inputs(season, week, state, active, need_owned)
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load waiver data: {error}{RESET}")
        return

    use_ppg = season_has_ppg(data["season_stats"])
    faab_histories = data.get("faab_histories") or {}
    reports = []
    for league in active:
        name = (league.get("name") or league["league_id"]).strip()
        use_owned = not is_dynasty(league)
        adds, drops, faab, open_spots = evaluate_league(
            league,
            data["rosters"].get(league["league_id"]) or [],
            user_id,
            data["players"],
            {
                "scoring": None,
                "projections": data["projections"],
                "trending24": data["trending24"],
                "trending72": data["trending72"],
                "season_stats": data["season_stats"],
                "recent_stats": data["recent_stats"],
                "owned_map": data["owned_map"],
                "use_ppg": use_ppg,
                "use_owned": use_owned,
            },
            faab_history=faab_histories.get(league["league_id"]),
        )
        reports.append((name, adds, drops, use_owned, faab, open_spots))

    if skipped:
        print(f"{DIM}Skipped {skipped} best-ball league(s).{RESET}")
    display(week, use_ppg, reports)


if __name__ == "__main__":
    main()