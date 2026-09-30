"""
Title: Injury Checker
Description: Shows Out/Doubtful players and flags Sleeper IR moves across my fantasy football leagues.
Usage: python injury_checker.py
"""

import sys
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    CYAN,
    DIM,
    GREEN,
    MAGENTA,
    ORANGE,
    RED,
    RESET,
    USERNAME,
    YELLOW,
    apply_matchup_starters,
    bench_ids,
    colorize,
    configure_stdout,
    current_week,
    fetch_league_matchups,
    field,
    find_roster,
    is_best_ball,
    load_bootstrap,
    load_league_data,
    load_players,
    matchup_for_roster,
    player_name,
    player_team,
    starting_slots,
)

ACTION_W, LOC_W, POS_W, TEAM_W, NAME_W, STATUS_W = 12, 8, 5, 5, 25, 12
WIDTH = 76

# Questionable is intentionally excluded from the watch list.
WATCH_INJURIES = {
    "out": "Out",
    "doubtful": "Doubtful",
}
ALWAYS_ELIGIBLE_INJURY = {
    "ir": "IR",
    "pup": "PUP",
}
ALWAYS_ELIGIBLE_STATUS = {
    "injured reserve": "IR",
    "physically unable to perform": "PUP",
    "non football injury": "NFI",
}
SETTING_ELIGIBILITY = {
    "out": ("reserve_allow_out", "Out"),
    "doubtful": ("reserve_allow_doubtful", "Doubtful"),
    "sus": ("reserve_allow_sus", "Suspended"),
    "suspended": ("reserve_allow_sus", "Suspended"),
    "na": ("reserve_allow_na", "NA"),
    "dnr": ("reserve_allow_dnr", "DNR"),
    "cov": ("reserve_allow_cov", "COVID"),
    "covid": ("reserve_allow_cov", "COVID"),
    "covid-19": ("reserve_allow_cov", "COVID"),
}
ACTION_ORDER = {
    "MOVE OUT": 0,
    "MOVE TO IR": 1,
    "REVIEW": 2,
    "ON IR": 3,
}


def player_marks(player):
    injury = (player.get("injury_status") or "").strip().lower()
    status = (player.get("status") or "").strip()
    return injury, status


def watch_injury(player):
    injury, _ = player_marks(player)
    return WATCH_INJURIES.get(injury)


def ir_eligibility(player, league):
    settings = league.get("settings") or {}
    injury, status = player_marks(player)
    status_key = status.lower()

    if status_key in ALWAYS_ELIGIBLE_STATUS:
        return True, ALWAYS_ELIGIBLE_STATUS[status_key]
    if injury in ALWAYS_ELIGIBLE_INJURY:
        return True, ALWAYS_ELIGIBLE_INJURY[injury]

    setting = SETTING_ELIGIBILITY.get(injury)
    if setting:
        key, label = setting
        return bool(settings.get(key)), label

    return False, status or "Active"


def league_ir_slots(league):
    value = (league.get("settings") or {}).get("reserve_slots") or 0
    try:
        return max(0, int(value))
    except (TypeError, ValueError):
        return 0


def add_issue(issues, seen, *, action, location, player_id, player, status):
    key = (action, location, player_id)
    if key in seen:
        return
    seen.add(key)
    issues.append({
        "action": action,
        "location": location,
        "player_id": player_id,
        "player": player,
        "status": status,
    })


def roster_locations(league, roster):
    slots = starting_slots(league, roster)
    starter_ids = {
        player_id for _, player_id in slots if player_id and player_id != "0"
    }
    bench = bench_ids(roster, starter_ids)
    reserve = [
        player_id for player_id in (roster.get("reserve") or [])
        if player_id and player_id != "0"
    ]
    taxi = [
        player_id for player_id in (roster.get("taxi") or [])
        if player_id and player_id != "0"
    ]

    locations = {}
    for player_id in starter_ids:
        locations[player_id] = "START"
    for player_id in bench:
        locations[player_id] = "BENCH"
    for player_id in reserve:
        locations[player_id] = "IR"
    for player_id in taxi:
        locations[player_id] = "TAXI"
    return locations, starter_ids, set(bench), reserve


def check_league(league, roster, players):
    locations, starter_ids, bench, reserve = roster_locations(league, roster)
    issues = []
    seen = set()

    for player_id in reserve:
        player = players.get(player_id)
        if not player:
            add_issue(
                issues, seen,
                action="MOVE OUT", location="IR",
                player_id=player_id, player={}, status="Unknown",
            )
            continue
        eligible, label = ir_eligibility(player, league)
        if not eligible:
            add_issue(
                issues, seen,
                action="MOVE OUT", location="IR",
                player_id=player_id, player=player, status=label,
            )

    for player_id in starter_ids | bench:
        player = players.get(player_id)
        if not player:
            continue
        eligible, label = ir_eligibility(player, league)
        if eligible:
            add_issue(
                issues, seen,
                action="MOVE TO IR",
                location=locations.get(player_id, "ROSTER"),
                player_id=player_id, player=player, status=label,
            )

    for player_id in roster.get("players") or []:
        if not player_id or player_id == "0":
            continue
        player = players.get(player_id)
        if not player:
            continue
        injury = watch_injury(player)
        if not injury:
            continue

        location = locations.get(player_id, "ROSTER")
        if ("MOVE TO IR", location, player_id) in seen:
            continue

        eligible, _ = ir_eligibility(player, league)
        if location == "IR":
            action = "ON IR" if eligible else "MOVE OUT"
        elif eligible and location in {"START", "BENCH"}:
            action = "MOVE TO IR"
        else:
            action = "REVIEW"

        add_issue(
            issues, seen,
            action=action, location=location,
            player_id=player_id, player=player, status=injury,
        )

    issues.sort(key=lambda item: (
        ACTION_ORDER.get(item["action"], 9),
        item["location"],
        player_name(item["player"], item["player_id"]).lower(),
    ))
    return issues, len(reserve)


def action_color(action):
    return {
        "MOVE OUT": RED,
        "MOVE TO IR": GREEN,
        "REVIEW": ORANGE,
        "ON IR": CYAN,
    }.get(action)


def status_color(status):
    if status == "Out":
        return RED
    if status == "Doubtful":
        return ORANGE
    if status in {"IR", "PUP", "NFI"}:
        return YELLOW
    return DIM


def issue_row(issue):
    player = issue["player"]
    return (
        f"  {field(issue['action'], ACTION_W, action_color(issue['action']))}"
        f"{field(issue['location'], LOC_W, CYAN)}"
        f"{field(player.get('position') or '?', POS_W)}"
        f"{field(player_team(player) or '—', TEAM_W, DIM)}"
        f"{field(player_name(player, issue['player_id']), NAME_W)}"
        f"{field(issue['status'], STATUS_W, status_color(issue['status']))}"
    )


def header_row():
    return colorize(DIM, (
        f"  {field('ACTION', ACTION_W)}"
        f"{field('LOC', LOC_W)}"
        f"{field('POS', POS_W)}"
        f"{field('TM', TEAM_W)}"
        f"{field('PLAYER', NAME_W)}"
        f"{field('STATUS', STATUS_W)}"
    ))


def display(reports, best_ball_skipped):
    dirty = [row for row in reports if row[3]]
    extra = (
        f"  ·  {best_ball_skipped} best ball skipped"
        if best_ball_skipped else ""
    )

    print(f"\n{BOLD}INJURY CHECKER{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")

    if not dirty:
        print(
            f"{GREEN}{len(reports)} leagues checked · "
            f"no Out/Doubtful players or IR moves{RESET}"
            f"{colorize(DIM, extra)}"
        )
        print("═" * WIDTH)
        print()
        return

    print(
        f"{YELLOW}{len(dirty)} of {len(reports)} leagues have "
        f"injuries or IR moves{RESET}"
        f"{colorize(DIM, extra)}"
    )
    print()

    for index, (name, reserve_used, reserve_slots, issues) in enumerate(dirty):
        if index:
            print(colorize(DIM, "─" * WIDTH))
            print()

        ir_text = f"IR {reserve_used}/{reserve_slots}"
        ir_color = RED if reserve_slots and reserve_used > reserve_slots else DIM
        print(f"{MAGENTA}{BOLD}[!]  {name}{RESET}  {colorize(ir_color, ir_text)}")
        print(header_row())
        for issue in issues:
            print(issue_row(issue))
        print()

    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    print(f"\n{DIM}Checking Sleeper injuries for {USERNAME}...{RESET}")

    try:
        state, user, leagues = load_bootstrap()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not reach Sleeper: {error}{RESET}")
        return

    if not user or not user.get("user_id"):
        print(f"\n{RED}Sleeper user {USERNAME} not found.{RESET}")
        return

    season = state.get("league_season") or state.get("season")
    if not leagues:
        print(f"\n{YELLOW}No NFL leagues for {season}.{RESET}")
        return

    active = [league for league in leagues if not is_best_ball(league)]
    skipped = len(leagues) - len(active)
    if not active:
        print(f"\n{YELLOW}No non-best-ball leagues to check.{RESET}")
        return

    user_id = user["user_id"]
    week = current_week(state)
    league_ids = [league["league_id"] for league in active]
    print(f"{DIM}Loading live player catalog and rosters...{RESET}")

    try:
        with ThreadPoolExecutor(max_workers=3) as executor:
            players_future = executor.submit(load_players)
            rosters_future = executor.submit(load_league_data, active)
            matchups_future = executor.submit(fetch_league_matchups, league_ids, week)
            players = players_future.result()
            rosters_by_league = rosters_future.result()
            matchups_by_league = matchups_future.result()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load injury data: {error}{RESET}")
        return

    reports = []
    for league in active:
        name = (league.get("name") or league["league_id"]).strip()
        reserve_slots = league_ir_slots(league)
        league_id = league["league_id"]
        roster = find_roster(rosters_by_league.get(league_id) or [], user_id)

        if not roster:
            reports.append((name, 0, reserve_slots, [{
                "action": "REVIEW",
                "location": "ROSTER",
                "player_id": "0",
                "player": {},
                "status": "No roster",
            }]))
            continue

        matchup = matchup_for_roster(
            matchups_by_league.get(league_id) or [],
            roster.get("roster_id"),
        )
        roster = apply_matchup_starters(roster, matchup)
        issues, reserve_used = check_league(league, roster, players)
        reports.append((name, reserve_used, reserve_slots, issues))

    display(reports, skipped)


if __name__ == "__main__":
    main()
