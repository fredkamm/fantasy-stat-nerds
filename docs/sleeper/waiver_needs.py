"""
Title: Waiver Needs
Description: Pick a league to see positional waiver leans plus each manager's FAAB bid tendencies from recent seasons.
Usage: python waiver_needs.py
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
    FLEX_ELIGIBLE,
    GREEN,
    RED,
    RESET,
    SKIP_SLOTS,
    SKILL_POSITIONS,
    SOFT_INJURY,
    USERNAME,
    YELLOW,
    colorize,
    configure_stdout,
    faab_remaining,
    faab_tendency_phrase,
    fetch_league_users,
    is_faab_league,
    is_my_roster,
    is_unplayable,
    leagues_for_rosters,
    load_bootstrap,
    load_faab_bid_history,
    load_league_data,
    load_players,
    load_projections,
    owner_label,
    pick_league,
    planning_week,
    player_team,
    position_demand,
    projected_points,
    rostered_ids,
    starting_slots,
    team_schedule,
)

WIDTH = 60
# Usable starter floors (league scoring varies; these are soft).
STARTER_FLOOR = {"QB": 12.0, "RB": 8.0, "WR": 8.0, "TE": 5.0}
# Free agent must clear this to count as a real waiver target.
FA_FLOOR = {"QB": 8.0, "RB": 5.0, "WR": 5.0, "TE": 4.0}
NEED_THRESHOLD = 0.35
SOFT_LEAN_FLOOR = 0.18
SOFT_INJURY_WEIGHT = {"doubtful": 1.2, "questionable": 0.45}


def on_bye(player, schedule):
    team = player_team(player)
    return bool(team and schedule and team not in schedule)


def fa_quality_by_position(rosters, players, projections, scoring):
    """Best available free-agent projection at each skill position."""
    taken = rostered_ids(rosters)
    best = {pos: 0.0 for pos in SKILL_POSITIONS}
    for player_id, player in (players or {}).items():
        if player_id in taken or not isinstance(player, dict):
            continue
        pos = player.get("position")
        if pos not in SKILL_POSITIONS or is_unplayable(player):
            continue
        points = projected_points(player_id, player, projections, scoring) or 0.0
        if points > best[pos]:
            best[pos] = points
    return best


def attribute_slot_need(scores, slot, player, weight):
    """Add hole weight to the right positional bucket(s)."""
    if player and player.get("position") in SKILL_POSITIONS:
        scores[player["position"]] += weight
        return
    if slot in SKILL_POSITIONS:
        scores[slot] += weight
        return
    eligible = FLEX_ELIGIBLE.get(slot, set()) & set(SKILL_POSITIONS)
    if not eligible:
        return
    share = weight / len(eligible)
    for pos in eligible:
        scores[pos] += share


def soft_injury_weight(player):
    injury = (player.get("injury_status") or "").strip().lower()
    if injury not in SOFT_INJURY:
        return 0.0
    return SOFT_INJURY_WEIGHT.get(injury, 0.0)


def starter_hole_weight(player_id, player, schedule, projections, scoring):
    """Return urgency weight for a starting slot (0 = fine)."""
    if not player_id or player_id == "0" or not player:
        return 2.2
    if is_unplayable(player):
        return 2.6
    if on_bye(player, schedule):
        return 2.0
    soft = soft_injury_weight(player)
    points = projected_points(player_id, player, projections, scoring)
    if points is None:
        return max(1.0, soft)
    floor = STARTER_FLOOR.get(player.get("position"), 6.0)
    mild = 0.55 if player.get("position") == "TE" else 1.0
    if points < floor * 0.55:
        return 1.1 + soft
    if points < floor * 0.75:
        return 0.7 + soft
    if points < floor:
        return (0.35 * mild) + soft
    if points < floor * 1.15:
        return (0.2 * mild) + soft
    return soft


def depth_need(league, roster, players, projections, scoring, schedule):
    """Extra need when a position has too few healthy/this-week options."""
    demand = position_demand(league)
    scores = {pos: 0.0 for pos in SKILL_POSITIONS}

    for pos in SKILL_POSITIONS:
        usable = []
        hurt_or_bye = 0
        for player_id in roster.get("players") or []:
            if not player_id or player_id == "0":
                continue
            player = players.get(player_id) or {}
            if player.get("position") != pos:
                continue
            if is_unplayable(player) or on_bye(player, schedule):
                hurt_or_bye += 1
                continue
            points = projected_points(player_id, player, projections, scoring) or 0.0
            usable.append(points)

        usable.sort(reverse=True)
        slots = max(1, int(round(demand.get(pos, 0.5))))
        soft_scale = 0.55 if pos == "TE" else 1.0
        if len(usable) < slots:
            scores[pos] += (slots - len(usable)) * 1.6
        elif len(usable) < slots + 1:
            scores[pos] += 0.85 * soft_scale
        elif len(usable) < slots + 2:
            scores[pos] += 0.35 * soft_scale
        if hurt_or_bye:
            scores[pos] += min(hurt_or_bye, 3) * 0.4
        spare = usable[slots:]
        if spare:
            floor = STARTER_FLOOR.get(pos, 6.0)
            weak = sum(1 for pts in spare[:2] if pts < floor * 0.7)
            scores[pos] += weak * 0.25 * soft_scale
    return scores


def upgrade_pressure(league, roster, players, projections, scoring, fa_quality):
    """Managers often bid to upgrade a mediocre starter when the wire has juice."""
    demand = position_demand(league)
    scores = {pos: 0.0 for pos in SKILL_POSITIONS}
    by_pos = defaultdict(list)

    for player_id in roster.get("players") or []:
        if not player_id or player_id == "0":
            continue
        player = players.get(player_id) or {}
        pos = player.get("position")
        if pos not in SKILL_POSITIONS or is_unplayable(player):
            continue
        points = projected_points(player_id, player, projections, scoring) or 0.0
        by_pos[pos].append(points)

    for pos in SKILL_POSITIONS:
        owned = sorted(by_pos.get(pos) or [], reverse=True)
        slots = max(1, int(round(demand.get(pos, 0.5))))
        if not owned:
            scores[pos] += 0.9
            continue
        worst_starter = owned[min(slots, len(owned)) - 1]
        best_fa = fa_quality.get(pos) or 0.0
        floor = FA_FLOOR.get(pos, 4.0)
        if best_fa < floor:
            continue
        te_scale = 0.5 if pos == "TE" else 1.0
        if best_fa >= worst_starter * 0.85:
            gap = max(0.0, best_fa - worst_starter)
            scores[pos] += (
                0.45 + min(gap / max(floor, 1.0), 1.0) * 0.55
            ) * te_scale
        elif best_fa >= floor * 1.4 and worst_starter < STARTER_FLOOR.get(pos, 6.0):
            scores[pos] += 0.3 * te_scale
    return scores


def apply_fa_availability(scores, fa_quality):
    """Downweight leans when the wire is barren — don't wipe them out."""
    adjusted = {}
    for pos, score in scores.items():
        if score <= 0:
            adjusted[pos] = 0.0
            continue
        best = fa_quality.get(pos) or 0.0
        floor = FA_FLOOR.get(pos, 4.0)
        if best < floor * 0.6:
            adjusted[pos] = score * 0.35
        elif best < floor:
            adjusted[pos] = score * 0.65
        else:
            factor = 0.7 + 0.3 * min(best / (floor * 2.5), 1.0)
            adjusted[pos] = score * factor
    return adjusted


def roster_chase_scores(
    league,
    roster,
    players,
    projections,
    scoring,
    schedule,
    fa_quality,
):
    """Absolute chase scores by position (not forced relative ranks)."""
    scores = {pos: 0.0 for pos in SKILL_POSITIONS}

    for slot, player_id in starting_slots(league, roster):
        if slot in SKIP_SLOTS:
            continue
        player = players.get(player_id) if player_id and player_id != "0" else None
        weight = starter_hole_weight(
            player_id, player, schedule, projections, scoring
        )
        if weight:
            attribute_slot_need(scores, slot, player, weight)

    depth = depth_need(league, roster, players, projections, scoring, schedule)
    upgrades = upgrade_pressure(
        league, roster, players, projections, scoring, fa_quality
    )
    for pos in SKILL_POSITIONS:
        scores[pos] += depth[pos] + upgrades[pos]

    return apply_fa_availability(scores, fa_quality)


def ranked_needs(need_by_pos, limit=3):
    ordered = sorted(
        need_by_pos.items(),
        key=lambda item: (-item[1], item[0]),
    )
    strong = [(pos, score) for pos, score in ordered if score >= NEED_THRESHOLD]
    if strong:
        return strong[:limit]
    if ordered and ordered[0][1] >= SOFT_LEAN_FLOOR:
        return ordered[:1]
    return []


def format_need_line(lean, also):
    if lean in {"—", "set"}:
        return lean
    if also:
        return f"{lean} (also {', '.join(also)})"
    return lean


def labeled(label, value, value_color=None):
    tag = colorize(DIM, f"{label:<4}")
    body = colorize(value_color, value) if value_color else value
    return f"  {tag}  {body}"


def display_needs(league, week, reports, faab_history=None):
    name = (league.get("name") or league["league_id"]).strip()
    week_label = f"Week {week}" if week else "No NFL week"
    show_faab = bool(faab_history and faab_history.get("faab"))
    budget = (faab_history or {}).get("budget")
    show_left = show_faab or any(row.get("faab_left") is not None for row in reports)

    print()
    print(f"{BOLD}WAIVER NEEDS{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"League:  {name}")
    print(f"Week:    {week_label}")
    print(f"Rival:   {len([row for row in reports if not row.get('is_me')])} opponents")
    if show_faab:
        seasons = faab_history.get("seasons") or []
        if len(seasons) >= 2:
            season_label = f"{seasons[-1]}–{seasons[0]}"
        else:
            season_label = ", ".join(seasons) if seasons else "—"
        bids = faab_history.get("bid_count") or 0
        avg = faab_history.get("league_avg")
        avg_text = f"${avg:.1f}" if isinstance(avg, (int, float)) else "—"
        budget_text = f"${budget}" if isinstance(budget, int) else "—"
        print(
            f"FAAB:    {budget_text} budgets · {bids} bids · "
            f"{season_label} · avg bid {avg_text}"
        )
    print()
    print(colorize(DIM, "─" * WIDTH))
    print()

    if not reports:
        print(f"  {YELLOW}No rosters found.{RESET}")
        print()
        print("═" * WIDTH)
        print()
        return

    for index, report in enumerate(reports):
        if index:
            print()

        lean = report["lean"]
        need_line = format_need_line(lean, report["also"])
        lean_color = GREEN if lean not in {"—", "set"} else DIM
        left = report.get("faab_left")
        left_text = f"${left} left" if show_left and left is not None else ""

        name_plain = str(report["owner"] or "")
        name_painted = colorize(BOLD, name_plain) if report.get("is_me") else name_plain
        if left_text:
            print(f"  {name_painted} · {colorize(DIM, left_text)}")
        else:
            print(f"  {name_painted}")
        print(labeled("need", need_line, lean_color))
        if show_faab:
            print(labeled("faab", report.get("faab_text") or "no history", DIM))

        if report.get("is_me") and len(reports) > 1:
            print()
            print(colorize(DIM, "─" * WIDTH))

    print()
    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    print(f"\n{DIM}Loading Sleeper leagues for {USERNAME}...{RESET}")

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

    active = leagues_for_rosters(leagues)
    if not active:
        print(f"\n{YELLOW}No NFL leagues for {season}.{RESET}")
        return

    league = pick_league(active, "WAIVER NEEDS", WIDTH)
    if not league:
        print(f"\n{DIM}Cancelled.{RESET}\n")
        return

    league_id = league["league_id"]
    use_faab = is_faab_league(league)
    loading = "Loading rosters, schedule, waiver pool"
    if use_faab:
        loading += ", and FAAB history"
    print(f"\n{DIM}{loading}...{RESET}")

    try:
        with ThreadPoolExecutor(max_workers=8) as executor:
            players_future = executor.submit(load_players)
            projections_future = executor.submit(load_projections, season, week)
            schedule_future = executor.submit(team_schedule, season, week)
            rosters_future = executor.submit(load_league_data, [league])
            users_future = executor.submit(fetch_league_users, [league_id])
            faab_future = (
                executor.submit(load_faab_bid_history, league, 3, 18)
                if use_faab
                else None
            )
            players = players_future.result()
            projections = projections_future.result()
            schedule = schedule_future.result()
            rosters = rosters_future.result().get(league_id) or []
            users = users_future.result().get(league_id) or []
            faab_history = faab_future.result() if faab_future else None
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load league data: {error}{RESET}")
        return

    scoring = league.get("scoring_settings") or {}
    fa_quality = fa_quality_by_position(rosters, players, projections, scoring)
    faab_by_owner = (faab_history or {}).get("by_owner") or {}
    league_avg = (faab_history or {}).get("league_avg")

    def build_report(roster):
        scores = roster_chase_scores(
            league,
            roster,
            players,
            projections,
            scoring,
            schedule,
            fa_quality,
        )
        ranked = ranked_needs(scores)
        if ranked:
            lean = ranked[0][0]
            also = [pos for pos, _score in ranked[1:]]
            top = ranked[0][1]
        else:
            lean, also, top = "set", [], 0.0
        owner_id = roster.get("owner_id")
        profile = faab_by_owner.get(owner_id) if owner_id else None
        return {
            "owner": owner_label(roster, users),
            "lean": lean,
            "also": also,
            "top_need": top,
            "faab_left": faab_remaining(league, roster) if use_faab else None,
            "faab_text": faab_tendency_phrase(profile, league_avg),
            "faab_avg": (profile or {}).get("avg") or 0.0,
            "is_me": is_my_roster(roster, user_id),
        }

    mine = None
    reports = []
    for roster in rosters:
        report = build_report(roster)
        if report["is_me"]:
            mine = report
            continue
        reports.append(report)

    reports.sort(key=lambda row: (-row["top_need"], row["owner"].lower()))
    if mine:
        reports.insert(0, mine)

    display_needs(league, week, reports, faab_history=faab_history)


if __name__ == "__main__":
    main()
