"""
Title: League Lineups
Description: Flags other managers' starting-lineup problems (bye, Out, IR, etc.) across my leagues — commissioner activity helper.
Usage: python league_lineups.py
"""

import sys
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    ALWAYS_FLAG_REASONS,
    BOLD,
    CYAN,
    DIM,
    GREEN,
    HARD_INJURY,
    MAGENTA,
    RED,
    RESET,
    USERNAME,
    YELLOW,
    apply_matchup_starters,
    colorize,
    configure_stdout,
    current_week,
    fetch_league_matchups,
    fetch_league_users,
    field,
    is_best_ball,
    is_my_roster,
    load_bootstrap,
    load_league_data,
    load_players,
    load_week_stats,
    matchup_for_roster,
    owner_label,
    played_this_week,
    player_name,
    slot_label,
    starter_problem,
    starting_slots,
    team_schedule,
)

SLOT_W, NAME_W, REASON_W, WIDTH = 8, 24, 12, 72
SEVERE = frozenset(HARD_INJURY.values()) | {"empty"}


def reason_color(reason):
    if reason in SEVERE:
        return RED
    if reason == "Bye":
        return CYAN
    if reason in {"No NFL team", "Unknown player"}:
        return YELLOW
    return None


def check_roster(league, roster, players, teams_in_week, week_stats):
    flags = []
    for slot, player_id in starting_slots(league, roster):
        player = players.get(player_id) if player_id and player_id != "0" else None
        reason = starter_problem(player_id, player, teams_in_week)
        if not reason:
            continue
        # Skip mid-game rule-outs that already recorded snaps.
        if reason not in ALWAYS_FLAG_REASONS and played_this_week(player_id, week_stats):
            continue
        flags.append({
            "slot": slot,
            "player_id": player_id,
            "player": player or {},
            "reason": reason,
        })
    return flags


def flag_row(flag):
    empty = flag["reason"] == "empty"
    return (
        f"    {field(slot_label(flag['slot']), SLOT_W)}"
        f"{field('empty' if empty else player_name(flag['player'], flag['player_id']), NAME_W, RED if empty else None)}"
        f"{field(flag['reason'], REASON_W, reason_color(flag['reason']))}"
    )


def display(week, reports, skipped):
    dirty_count = sum(1 for _, managers in reports if managers)
    extra = f"  ·  {skipped} best ball skipped" if skipped else ""

    print(f"\n{BOLD}LEAGUE LINEUPS{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"Week:    {f'Week {week}' if week else 'No NFL week'}")

    if dirty_count:
        print(
            f"{YELLOW}{dirty_count} of {len(reports)} leagues have inactive starters{RESET}"
            f"{colorize(DIM, extra)}"
        )
    else:
        print(
            f"{GREEN}{len(reports)} leagues · all other managers' starters look set{RESET}"
            f"{colorize(DIM, extra)}"
        )
    print()

    for index, (name, managers) in enumerate(reports):
        if index:
            print(colorize(DIM, "─" * WIDTH))
            print()

        if not managers:
            print(f"{GREEN}{name}{RESET}")
            print(f"  {colorize(DIM, 'clean lineups')}")
            print()
            continue

        print(f"{MAGENTA}{BOLD}[!]  {name}{RESET}")
        for owner, flags in managers:
            print(f"  {BOLD}{owner}{RESET}")
            for flag in flags:
                print(flag_row(flag))
            print()

    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    print(f"\n{DIM}Checking other managers' lineups for {USERNAME}...{RESET}")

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
    week = current_week(state)

    if not leagues:
        print(f"\n{YELLOW}No NFL leagues for {season}.{RESET}")
        return

    active = [league for league in leagues if not is_best_ball(league)]
    skipped = len(leagues) - len(active)
    if not active:
        print(f"\n{YELLOW}No non-best-ball leagues to check.{RESET}")
        return

    league_ids = [league["league_id"] for league in active]
    print(f"{DIM}Loading live player catalog, rosters, users, and week stats...{RESET}")

    try:
        with ThreadPoolExecutor(max_workers=12) as executor:
            players_future = executor.submit(load_players)
            schedule_future = executor.submit(team_schedule, season, week)
            stats_future = executor.submit(load_week_stats, season, week)
            rosters_future = executor.submit(load_league_data, active)
            users_future = executor.submit(fetch_league_users, league_ids)
            matchups_future = executor.submit(fetch_league_matchups, league_ids, week)
            players = players_future.result()
            schedule = schedule_future.result()
            week_stats = stats_future.result()
            rosters_by_league = rosters_future.result()
            users_by_league = users_future.result()
            matchups_by_league = matchups_future.result()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load league data: {error}{RESET}")
        return

    teams_in_week = set(schedule)
    reports = []
    for league in active:
        name = (league.get("name") or league["league_id"]).strip()
        league_id = league["league_id"]
        rosters = rosters_by_league.get(league_id) or []
        users = users_by_league.get(league_id) or []
        matchups = matchups_by_league.get(league_id) or []

        managers = []
        for roster in rosters:
            if is_my_roster(roster, user_id):
                continue
            roster = apply_matchup_starters(
                roster,
                matchup_for_roster(matchups, roster.get("roster_id")),
            )
            flags = check_roster(league, roster, players, teams_in_week, week_stats)
            if flags:
                managers.append((owner_label(roster, users), flags))

        managers.sort(key=lambda item: item[0].lower())
        reports.append((name, managers))

    display(week, reports, skipped)


if __name__ == "__main__":
    main()
