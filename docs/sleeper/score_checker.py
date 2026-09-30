"""
Title: Score Checker
Description: Shows my current Sleeper matchup scores, point differential, starters left/live, and league median.
Usage: python score_checker.py
"""

import sys
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    DIM,
    GREEN,
    MAGENTA,
    RED,
    RESET,
    USERNAME,
    YELLOW,
    colorize,
    configure_stdout,
    fetch_league_matchups,
    fetch_league_users,
    field,
    find_opponent,
    find_roster,
    format_points,
    game_has_started,
    game_is_live,
    has_median,
    is_best_ball,
    league_median,
    load_bootstrap,
    load_league_data,
    load_players,
    matchup_for_roster,
    owner_label,
    player_team,
    scoring_week,
    team_schedule,
    week_roster,
)

WHO_W, SCORE_W, DIFF_W = 14, 7, 8
LEFT_W, LIVE_W, MEDIAN_W, MDIF_W = 6, 6, 8, 8
WIDTH = 72


def score_text(points):
    return format_points(points) or "0.0"


def diff_text(diff):
    if abs(diff) < 0.05:
        return "0.0"
    sign = "+" if diff > 0 else ""
    return f"{sign}{diff:.1f}"


def count_starters(roster, players, schedule, predicate):
    if not roster:
        return 0
    total = 0
    for player_id in roster.get("starters") or []:
        if not player_id or player_id == "0":
            continue
        team = player_team(players.get(player_id) or {})
        if team and predicate(team, schedule):
            total += 1
    return total


def build_report(league, my_roster, opp_roster, matchups, users, players, schedule):
    mine = matchup_for_roster(matchups, my_roster.get("roster_id") if my_roster else None)
    opp = matchup_for_roster(matchups, opp_roster.get("roster_id") if opp_roster else None)
    my_pts = float((mine or {}).get("points") or 0)
    opp_pts = float((opp or {}).get("points") or 0)
    return {
        "name": (league.get("name") or league["league_id"]).strip(),
        "opponent": owner_label(opp_roster, users) if opp_roster else "—",
        "my_pts": my_pts,
        "opp_pts": opp_pts,
        "diff": my_pts - opp_pts,
        "median": league_median(matchups) if has_median(league) else None,
        "my_left": count_starters(
            my_roster, players, schedule,
            lambda team, sched: not game_has_started(team, sched, missing=True),
        ),
        "opp_left": count_starters(
            opp_roster, players, schedule,
            lambda team, sched: not game_has_started(team, sched, missing=True),
        ),
        "my_live": count_starters(my_roster, players, schedule, game_is_live),
        "opp_live": count_starters(opp_roster, players, schedule, game_is_live),
    }


def print_header():
    print(
        f"  {field('MATCHUP', WHO_W, DIM)}"
        f"{field('LIVE', LIVE_W, DIM, align='>')}"
        f"{field('LEFT', LEFT_W, DIM, align='>')}"
        f"{field('SCORE', SCORE_W, DIM, align='>')}"
        f"{field('DIFF', DIFF_W, DIM, align='>')}"
        f"{field('MED', MEDIAN_W, DIM, align='>')}"
        f"{field('MDIF', MDIF_W, DIM, align='>')}"
    )


def side_row(label, live, left, score, *, bold=False, diff="", median="", mdif="",
             diff_color=None, median_color=None, mdif_color=None):
    return (
        f"  {field(label, WHO_W, BOLD if bold else None)}"
        f"{field(str(live), LIVE_W, GREEN if live else None, align='>')}"
        f"{field(str(left), LEFT_W, align='>')}"
        f"{field(score, SCORE_W, align='>')}"
        f"{field(diff, DIFF_W, diff_color, align='>')}"
        f"{field(median, MEDIAN_W, median_color, align='>')}"
        f"{field(mdif, MDIF_W, mdif_color, align='>')}"
    )


def print_row(report):
    diff = report["diff"]
    if diff > 0.05:
        diff_color = GREEN
    elif diff < -0.05:
        diff_color = RED
    else:
        diff_color = DIM

    median_text = mdif_text = ""
    median_color = mdif_color = None
    median = report["median"]
    if median is not None:
        median_text = score_text(median)
        mdif = report["my_pts"] - median
        mdif_text = diff_text(mdif)
        if mdif > 0.05:
            median_color = mdif_color = GREEN
        elif mdif < -0.05:
            median_color = mdif_color = RED
        else:
            median_color = mdif_color = DIM

    print(f"{MAGENTA}{BOLD}{report['name']}{RESET}")
    print(side_row(
        "YOU", report["my_live"], report["my_left"], score_text(report["my_pts"]),
        bold=True, diff=diff_text(diff), median=median_text, mdif=mdif_text,
        diff_color=diff_color, median_color=median_color, mdif_color=mdif_color,
    ))
    print(side_row(
        report["opponent"], report["opp_live"], report["opp_left"],
        score_text(report["opp_pts"]),
    ))
    print()


def display(week, reports):
    print(f"\n{BOLD}SCORE CHECKER{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"Week:    {f'Week {week}' if week else 'No NFL week'}")
    print(f"Leagues: {len(reports)}")
    print()
    print_header()
    print(colorize(DIM, "─" * WIDTH))
    print()

    for index, report in enumerate(reports):
        if index:
            print(colorize(DIM, "─" * WIDTH))
            print()
        print_row(report)

    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    print(f"\n{DIM}Loading Sleeper scores for {USERNAME}...{RESET}")

    try:
        state, user, leagues = load_bootstrap()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not reach Sleeper: {error}{RESET}")
        return

    if not user or not user.get("user_id"):
        print(f"\n{RED}Sleeper user {USERNAME} not found.{RESET}")
        return

    user_id = user["user_id"]
    week = scoring_week(state)
    season = state.get("league_season") or state.get("season")

    if not leagues:
        print(f"\n{YELLOW}No NFL leagues for {season}.{RESET}")
        return

    active = [league for league in leagues if not is_best_ball(league)]
    league_ids = [league["league_id"] for league in active]

    try:
        with ThreadPoolExecutor(max_workers=12) as executor:
            players_future = executor.submit(load_players)
            schedule_future = executor.submit(team_schedule, season, week)
            rosters_future = executor.submit(load_league_data, active)
            matchups_future = executor.submit(fetch_league_matchups, league_ids, week)
            users_future = executor.submit(fetch_league_users, league_ids)
            players = players_future.result()
            schedule = schedule_future.result()
            rosters_by = rosters_future.result()
            matchups_by = matchups_future.result()
            users_by = users_future.result()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load score data: {error}{RESET}")
        return

    reports = []
    for league in active:
        league_id = league["league_id"]
        rosters = rosters_by.get(league_id) or []
        matchups = matchups_by.get(league_id) or []
        users = users_by.get(league_id) or []

        my_roster = week_roster(find_roster(rosters, user_id), matchups)
        opp_roster, _ = find_opponent(matchups, my_roster, rosters)
        opp_roster = week_roster(opp_roster, matchups)

        reports.append(
            build_report(league, my_roster, opp_roster, matchups, users, players, schedule)
        )

    display(week, reports)


if __name__ == "__main__":
    main()
