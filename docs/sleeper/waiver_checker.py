"""
Title: Waiver Checker
Description: Suggests free-agent adds from projection, roster need, recent usage, dual trending, and FAAB bids tuned by leaguemate history.
Usage: python waiver_checker.py
"""

import sys
import time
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
    fetch_json,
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
    load_nfl_state,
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
    team_schedule,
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


BLEND_DYNASTY = 0.30
BLEND_REDRAFT = 0.50
NEED_TIEBREAK = 0.10  # Fred's change
_WEEK_ZERO_INJURY = frozenset({"out", "doubtful", "ir"})


def on_bye(player, schedule):
    """A team missing from the week schedule. An empty schedule is not a bye."""
    team = player_team(player)
    return bool(team and schedule and team not in schedule)


def position_coverage(supply, demand):
    """Starters plus 0.35 times the next two bench players."""
    coverage = {}
    for pos in SKILL_POSITIONS:
        ranked = sorted(supply.get(pos) or [], reverse=True)
        slots = max(1.0, demand.get(pos, 0.5))
        take = max(1, int(round(slots)))
        starter_cov = sum(ranked[:take])
        bench_cov = sum(ranked[take:take + 2]) * 0.35
        coverage[pos] = starter_cov + bench_cov
    return coverage


def this_week_points(
    player_id, player, projections, scoring, week_projections, dynasty, schedule
):
    injury = (player.get("injury_status") or "").strip().lower()
    # Fred's change: suspended and any other unavailable status count as 0.
    if is_unplayable(player) or injury in _WEEK_ZERO_INJURY:
        return 0.0
    if on_bye(player, schedule):
        if dynasty:
            return entry_ros4(
                {"player_id": player_id, "player": player},
                week_projections,
                scoring,
            )
        return 0.0
    return projected_points(player_id, player, projections, scoring) or 0.0


def season_points(player_id, player, week_projections, scoring, fc_map):
    entry = {"player_id": player_id, "player": player}
    ros = entry_ros4(entry, week_projections, scoring)
    return ros * (1.0 + entry_fc_value(entry, fc_map) / 100.0)


def roster_coverage_pair(
    league,
    roster,
    players,
    projections,
    scoring,
    week_projections,
    fc_map,
    schedule,
):
    """Fred's change. This-week coverage and season coverage by position."""
    dynasty = is_dynasty(league)
    demand = position_demand(league)
    week_supply = defaultdict(list)
    season_supply = defaultdict(list)
    for player_id in roster.get("players") or []:
        if not player_id or player_id == "0":
            continue
        player = players.get(player_id) or {}
        pos = player.get("position")
        if pos not in SKILL_POSITIONS:
            continue
        week_supply[pos].append(
            this_week_points(
                player_id,
                player,
                projections,
                scoring,
                week_projections,
                dynasty,
                schedule,
            )
        )
        season_supply[pos].append(
            season_points(player_id, player, week_projections, scoring, fc_map)
        )
    return (
        position_coverage(week_supply, demand),
        position_coverage(season_supply, demand),
    )


def _percentile_weakness(values):
    """Fred's change. Weakest coverage is 1, strongest is 0."""
    count = len(values)
    weakness = []
    for value in values:
        weaker = 0
        stronger = 0
        for other in values:
            if other < value:
                weaker += 1
            elif other > value:
                stronger += 1
        if count <= 1:
            weakness.append(0.0)
            continue
        tied = count - stronger - weaker
        avg_rank = weaker + (tied - 1) / 2.0
        weakness.append(1.0 - avg_rank / (count - 1))
    return weakness


def league_roster_needs(
    league,
    rosters,
    players,
    projections,
    scoring,
    week_projections,
    fc_map,
    schedule,
):
    """Fred's change. roster_id -> position need, stretched to 0..1.

    This week and the season are ranked against the league, then blended
    0.30 / 0.70 in dynasty and 0.50 / 0.50 in redraft.
    """
    weight = BLEND_DYNASTY if is_dynasty(league) else BLEND_REDRAFT
    rows = list(rosters or [])
    pairs = [
        roster_coverage_pair(
            league,
            roster,
            players,
            projections,
            scoring,
            week_projections,
            fc_map,
            schedule,
        )
        for roster in rows
    ]
    positions = list(SKILL_POSITIONS)
    week_weak = {}
    season_weak = {}
    for pos in positions:
        week_weak[pos] = _percentile_weakness([pair[0].get(pos, 0.0) for pair in pairs])
        season_weak[pos] = _percentile_weakness(
            [pair[1].get(pos, 0.0) for pair in pairs]
        )
    needs = {}
    for index, roster in enumerate(rows):
        blended = [
            weight * week_weak[pos][index] + (1.0 - weight) * season_weak[pos][index]
            for pos in positions
        ]
        scaled = minmax(blended, reverse=False)
        needs[roster.get("roster_id")] = {
            pos: scaled[pos_index] for pos_index, pos in enumerate(positions)
        }
    return needs


def roster_need_blend(roster, league_needs):
    """Fred's change. Fred's row from league_roster_needs."""
    row = (league_needs or {}).get(roster.get("roster_id"))
    if row:
        return row
    return {pos: 0.0 for pos in SKILL_POSITIONS}


def leaguemate_needs(rosters, user_id, league_needs):
    """Fred's change. Other rosters' rows from league_roster_needs."""
    mine = find_roster(rosters, user_id)
    mine_id = mine.get("roster_id") if mine else None
    needs = {}
    for roster in rosters or []:
        roster_id = roster.get("roster_id")
        if mine_id is not None and roster_id == mine_id:
            continue
        needs[roster_id] = roster_need_blend(roster, league_needs)
    return needs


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
    # Fred's change: need is a tiebreaker, not part of the weighted sum.
    weights.pop("need", None)
    total = sum(weights.values()) or 1.0
    weights = {key: value / total for key, value in weights.items()}
    n = len(entries)
    scaled = {
        "proj": minmax([entry["proj"] for entry in entries]),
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
        base = sum(weights.get(key, 0) * scaled[key][index] for key in scaled)
        need = float(item.get("need") or 0.0)
        item["score"] = base * (1.0 + NEED_TIEBREAK * need)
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


FC_BOTTOM_TIER = 100
FC_PROJ_EDGE = 1.0
_FC_VALUE_CACHE = {}
_ROS_PROJ_CACHE = None


def fantasycalc_league_key(league):
    """Match FantasyCalc to dynasty/redraft, QB count, teams, and PPR."""
    dynasty = is_dynasty(league)
    num_qbs = 2 if league_is_superflex(league) else 1
    num_teams = int(league.get("total_rosters") or 12)
    rec = float((league.get("scoring_settings") or {}).get("rec") or 0)
    if rec >= 0.9:
        ppr = 1
    elif rec >= 0.4:
        ppr = 0.5
    else:
        ppr = 0
    return dynasty, num_qbs, num_teams, ppr


def load_fantasycalc_values(league):
    """sleeperId -> FantasyCalc value for this league's format."""
    key = fantasycalc_league_key(league)
    cached = _FC_VALUE_CACHE.get(key)
    if cached is not None:
        return cached
    dynasty, num_qbs, num_teams, ppr = key
    url = (
        "https://api.fantasycalc.com/values/current"
        f"?isDynasty={str(dynasty).lower()}"
        f"&numQbs={num_qbs}&numTeams={num_teams}&ppr={ppr}"
    )
    rows = None
    last_error = None
    for attempt in range(4):
        try:
            rows = fetch_json(url) or []
            break
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            last_error = error
            time.sleep(0.5 * (attempt + 1))
    if rows is None:
        raise RuntimeError(f"FantasyCalc fetch failed for {key}: {last_error}")
    values = {}
    for row in rows:
        player = row.get("player") or {}
        sleeper_id = player.get("sleeperId")
        if sleeper_id:
            values[str(sleeper_id)] = float(row.get("value") or 0)
    _FC_VALUE_CACHE[key] = values
    return values


def load_ros_week_projections():
    """Next 4 planning weeks of Sleeper projections (bye weeks omitted later)."""
    global _ROS_PROJ_CACHE
    state = load_nfl_state()
    season = state.get("league_season") or state.get("season")
    week = planning_week(state)
    if (
        _ROS_PROJ_CACHE
        and _ROS_PROJ_CACHE[0] == season
        and _ROS_PROJ_CACHE[1] == week
    ):
        return _ROS_PROJ_CACHE[2]
    weeks = {}
    if season and week:
        for offset in range(4):
            weeks[int(week) + offset] = load_projections(season, int(week) + offset) or {}
    _ROS_PROJ_CACHE = (season, week, weeks)
    return weeks


def entry_fc_value(entry, fc_map):
    return float(fc_map.get(str(entry["player_id"]), 0) or 0)


def entry_ros4(entry, week_projections, scoring):
    """Next-4 average projection; bye/missing weeks skipped. Never zero on injury alone."""
    player_id = entry["player_id"]
    player = entry.get("player") or {}
    samples = []
    for projections in (week_projections or {}).values():
        points = projected_points(player_id, player, projections, scoring)
        if isinstance(points, (int, float)):
            samples.append(float(points))
    if samples:
        return sum(samples) / len(samples)
    ppg = entry.get("ppg")
    if isinstance(ppg, (int, float)) and ppg > 0:
        return float(ppg)
    proj = entry.get("proj")
    if isinstance(proj, (int, float)) and proj > 0:
        return float(proj)
    return 0.0


def is_ir_status(player):
    injury = (player.get("injury_status") or "").strip().lower()
    return injury == "ir"


def entry_pos(entry):
    return (entry.get("player") or {}).get("position") or "?"


def is_young_player(player):
    """Dynasty/redraft shield: age <= 24 or years_exp <= 1."""
    age = player.get("age")
    exp = player.get("years_exp")
    if isinstance(age, (int, float)) and age <= 24:
        return True
    if isinstance(exp, (int, float)) and exp <= 1:
        return True
    return False


def is_droppable_for_add(
    add,
    add_fc,
    add_ros,
    drop,
    drop_fc,
    drop_ros,
    *,
    superflex,
    starter_ids,
):
    """FantasyCalc value gate plus +1 ROS4 edge. Blocks IR and SF backup QBs.

    Rule 5: starters and young players (age <= 24 or years_exp <= 1) may only
    be dropped for an add at the same position.
    """
    player = drop.get("player") or {}
    if is_ir_status(player):
        return False
    if superflex and is_qb(player) and drop["player_id"] not in starter_ids:
        return False
    bottom_tier = drop_fc < FC_BOTTOM_TIER
    value_ok = bottom_tier or add_fc >= drop_fc
    proj_ok = add_ros >= drop_ros + FC_PROJ_EDGE
    if not (value_ok and proj_ok):
        return False
    # Rule 5 — same-pos only for starters or young assets.
    needs_same_pos = (
        drop["player_id"] in starter_ids
        or is_young_player(player)
    )
    if needs_same_pos and entry_pos(add) != entry_pos(drop):
        return False
    return True


def assign_drops(adds, roster_entries, starter_ids, league, scoring):
    """One drop per add, lowest FantasyCalc first. An add with no drop is kept without one.

    Taxi/reserve players are already absent from roster_entries (bench_ids).
    """
    if not adds:
        return {}
    if not roster_entries:
        return {}

    # Fred's change: if FantasyCalc is still down after 4 tries, keep the adds and skip drops.
    try:
        fc_map = load_fantasycalc_values(league)
    except RuntimeError:
        return {}
    week_projections = load_ros_week_projections()
    superflex = league_is_superflex(league)
    starter_ids = set(starter_ids or ())

    pool = []
    for entry in roster_entries:
        if is_ir_status(entry.get("player") or {}):
            continue
        item = dict(entry)
        item["_fc"] = entry_fc_value(entry, fc_map)
        item["_ros4"] = entry_ros4(entry, week_projections, scoring)
        pool.append(item)

    drops = {}
    used = set()
    for add in adds:
        add_fc = entry_fc_value(add, fc_map)
        add_ros = entry_ros4(add, week_projections, scoring)
        cands = [
            entry
            for entry in pool
            if entry["player_id"] not in used
            and is_droppable_for_add(
                add,
                add_fc,
                add_ros,
                entry,
                entry["_fc"],
                entry["_ros4"],
                superflex=superflex,
                starter_ids=starter_ids,
            )
        ]
        if not cands:
            continue
        cands.sort(
            key=lambda entry: (
                entry["_fc"],
                entry["_ros4"],
                0 if entry["player_id"] not in starter_ids else 1,
                player_name(entry.get("player") or {}, entry["player_id"]),
            )
        )
        chosen = cands[0]
        used.add(chosen["player_id"])
        clean = {key: value for key, value in chosen.items() if not key.startswith("_")}
        drops[add["player_id"]] = [clean]
    return drops


def unique_drops(adds, drops_needed):
    """Drop suggestion for the top add. Each add gets at most one drop."""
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
                    for drop in drops:
                        print(player_row(
                            drop,
                            use_ppg,
                            use_owned,
                            False,
                            proj_color=ORANGE,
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

    try:
        fc_map = load_fantasycalc_values(league)
    except RuntimeError:
        fc_map = None
    week_projections = load_ros_week_projections()
    # Fred's change: one league-relative need map, then Fred's row.
    league_needs = league_roster_needs(
        league,
        rosters,
        players,
        ctx["projections"],
        ctx["scoring"],
        week_projections,
        fc_map or {},
        ctx.get("schedule") or {},
    )
    need_by_pos = roster_need_blend(roster, league_needs)
    fa_entries = available_entries(rosters, players, ctx, need_by_pos)

    slots = starting_slots(league, roster)
    starter_ids = {
        player_id
        for _, player_id in slots
        if player_id and player_id != "0"
    }
    bench_id_list = bench_ids(roster, starter_ids)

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
    if open_spots == 0 and fc_map is not None:
        roster_list = list(roster_by_id.values())
        drops = assign_drops(
            fa_ranked,
            roster_list,
            starter_ids,
            league,
            ctx["scoring"],
        )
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
            "schedule": pool.submit(team_schedule, season, week),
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
                "schedule": data.get("schedule") or {},
            },
            faab_history=faab_histories.get(league["league_id"]),
        )
        reports.append((name, adds, drops, use_owned, faab, open_spots))

    if skipped:
        print(f"{DIM}Skipped {skipped} best-ball league(s).{RESET}")
    display(week, use_ppg, reports)


if __name__ == "__main__":
    main()