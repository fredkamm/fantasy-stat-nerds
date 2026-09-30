"""
Title: Lineup Checker
Description: Flags Sleeper lineup problems across my fantasy football leagues.
Usage: python lineup_checker.py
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
    HARD_INJURY,
    MAGENTA,
    ORANGE,
    RED,
    RESET,
    ROSE,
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
    format_points,
    game_has_started,
    is_best_ball,
    is_qb,
    kickoff_ms,
    load_bootstrap,
    load_league_data,
    load_players,
    load_projections,
    matchup_for_roster,
    matchup_parts,
    player_name,
    player_team,
    projected_points,
    slot_eligible,
    slot_label,
    starter_problem,
    starting_slots,
    team_schedule,
)

MAX_BENCH = 5
SLOT_W, NAME_W, FLAG_W, OPP_W, TIME_W, PROJ_W = 8, 24, 3, 5, 12, 6
WIDTH = 60

DEDICATED = {"RB", "WR", "TE"}
INJURY_BADGE = {
    "Out": "O",
    "IR": "IR",
    "PUP": "P",
    "Suspended": "S",
    "Inactive": "I",
    "DNR": "DNR",
    "COVID": "C",
    "Doubtful": "D",
    "Questionable": "Q",
}
BENCH_OK = {None, "Questionable", "Doubtful"}
SEVERE = frozenset(HARD_INJURY.values()) | {
    "empty", "No NFL team", "Unknown player", "No roster found",
}


def reason_color(reason):
    if not reason:
        return None
    if reason in SEVERE or reason.lower() in {
        "inactive", "injured reserve", "non football injury",
    }:
        return RED
    if reason == "Doubtful":
        return ROSE
    if reason == "Questionable":
        return YELLOW
    if reason == "Bye":
        return CYAN
    return None


def injury_badge(reason):
    return INJURY_BADGE.get(reason, "") if reason else ""


def format_projection(points, color=None):
    if points is False:
        return field("", PROJ_W)
    text = format_points(points)
    if not text:
        return field("—", PROJ_W, DIM, align=">")
    return field(text, PROJ_W, color, align=">")


def display_proj(points):
    return None if points is None else round(float(points), 1)


def schedule_parts(player, schedule, *, bye=False):
    if bye:
        return "BYE", ""
    if not player:
        return "", ""
    return matchup_parts(player_team(player), schedule)


def player_locked(player, schedule):
    return game_has_started(player_team(player or {}), schedule)


def starter_entries(league, roster, players, schedule):
    entries = []
    for slot, player_id in starting_slots(league, roster):
        if not player_id or player_id == "0":
            continue
        player = players.get(player_id) or {}
        entries.append({
            "slot": slot,
            "player_id": player_id,
            "player": player,
            "kickoff": kickoff_ms(player_team(player), schedule),
        })
    return entries


def _best_later_swap(early, candidates, early_slot):
    later = [
        item for item in candidates
        if item["kickoff"] is not None
        and early["kickoff"] is not None
        and item["kickoff"] > early["kickoff"]
        and slot_eligible(early_slot, item["player"])
        and slot_eligible(item["slot"], early["player"])
    ]
    if not later:
        return None
    later.sort(key=lambda item: item["kickoff"], reverse=True)
    return {"early": early, "later": later[0]}


def check_timing(league, roster, players, schedule):
    entries = starter_entries(league, roster, players, schedule)
    dedicated = [
        item for item in entries
        if item["slot"] in DEDICATED and item["kickoff"] is not None
    ]
    flags = []

    for flex in entries:
        if flex["slot"] != "FLEX" or flex["kickoff"] is None:
            continue
        swap = _best_later_swap(flex, dedicated, flex["slot"])
        if swap:
            flags.append(swap)

    qb_list = [item for item in entries if item["slot"] == "QB"]
    for sf in entries:
        if sf["slot"] != "SUPER_FLEX" or sf["kickoff"] is None:
            continue
        if is_qb(sf["player"]):
            for qb in qb_list:
                if not is_qb(qb["player"]) or qb["kickoff"] is None:
                    continue
                if sf["kickoff"] < qb["kickoff"]:
                    flags.append({"early": sf, "later": qb})
                    break
            continue
        swap = _best_later_swap(sf, dedicated, "SUPER_FLEX")
        if swap:
            flags.append(swap)

    return flags


def row(slot, name, flag, opponent, when, points, *, name_color=None, flag_color=None, proj_color=None):
    return (
        f"  {field(slot_label(slot), SLOT_W)}"
        f"{field(name, NAME_W, name_color)}"
        f"{field(flag, FLAG_W, flag_color)}"
        f"{field(opponent, OPP_W, CYAN if opponent == 'BYE' else DIM)}"
        f"{field(when, TIME_W, GREEN if when == 'live' else DIM)}"
        f"{format_projection(points, proj_color)}"
    )


def bench_options(slot, roster, starter_ids, players, teams_in_week, projections, scoring, schedule):
    options = []
    for player_id in bench_ids(roster, starter_ids):
        player = players.get(player_id) or {}
        if not slot_eligible(slot, player) or player_locked(player, schedule):
            continue
        reason = starter_problem(player_id, player, teams_in_week, soft=True)
        if reason not in BENCH_OK:
            continue
        points = projected_points(player_id, player, projections, scoring)
        options.append((player_id, player, reason, points))
    options.sort(key=lambda item: (
        item[3] is None,
        -(item[3] or 0),
        player_name(item[1], item[0]).lower(),
    ))
    return options


def higher_proj_bench(options, starter_points):
    starter = display_proj(starter_points)
    if starter is None:
        return []
    better = []
    for item in options:
        points = display_proj(item[3])
        if points is not None and points > starter:
            better.append(item)
    return better


def check_league(league, roster, players, teams_in_week, projections, schedule):
    scoring = league.get("scoring_settings") or {}
    slots = starting_slots(league, roster)
    starter_ids = {
        player_id for _, player_id in slots if player_id and player_id != "0"
    }

    problems = []
    for slot, player_id in slots:
        player = players.get(player_id) if player_id and player_id != "0" else None
        if player and player_locked(player, schedule):
            continue

        reason = starter_problem(player_id, player, teams_in_week, soft=True)
        points = projected_points(player_id, player or {}, projections, scoring)
        options = bench_options(
            slot, roster, starter_ids, players, teams_in_week,
            projections, scoring, schedule,
        )

        if reason:
            bench = options
        else:
            bench = higher_proj_bench(options, points)
            if not bench:
                continue
            reason = "upgrade"

        problems.append({
            "slot": slot,
            "player_id": player_id,
            "player": player or {},
            "reason": reason,
            "points": points,
            "bench": bench,
        })
    return problems


def starter_row(problem, schedule):
    reason = problem["reason"]
    slot = problem["slot"]
    opponent, when = schedule_parts(
        problem.get("player"), schedule, bye=(reason == "Bye"),
    )

    if reason == "empty":
        return row(slot, "empty", "", "", "", None, name_color=RED)
    if reason == "upgrade":
        return row(
            slot,
            player_name(problem["player"], problem["player_id"]),
            "", opponent, when, problem.get("points"),
            name_color=ORANGE, proj_color=ORANGE,
        )
    if not problem["player"]:
        return row(slot, reason, "", "", "", None, name_color=reason_color(reason))

    color = reason_color(reason)
    return row(
        slot,
        player_name(problem["player"], problem["player_id"]),
        injury_badge(reason), opponent, when, problem.get("points"),
        name_color=color, flag_color=color,
    )


def print_problem(problem, schedule):
    print(starter_row(problem, schedule))
    bench = problem["bench"]
    if not bench:
        print(row("", "none", "", "", "", False, name_color=DIM))
        return

    upgrade = problem["reason"] == "upgrade"
    for player_id, player, reason, points in bench[:MAX_BENCH]:
        opponent, when = schedule_parts(player, schedule)
        print(row(
            "",
            player_name(player, player_id),
            injury_badge(reason),
            opponent,
            when,
            points,
            flag_color=reason_color(reason),
            proj_color=GREEN if upgrade else None,
        ))
    leftover = len(bench) - MAX_BENCH
    if leftover > 0:
        print(row("", f"+{leftover} more", "", "", "", False, name_color=DIM))


def print_timing_flag(flag, schedule):
    early, later = flag["early"], flag["later"]
    _, early_when = schedule_parts(early["player"], schedule)
    _, later_when = schedule_parts(later["player"], schedule)
    early_slot = slot_label(early["slot"])
    later_slot = slot_label(later["slot"])

    print(
        f"  {field(early_slot, SLOT_W, ORANGE)}"
        f"{field(player_name(early['player'], early['player_id']), NAME_W, ORANGE)}"
        f"{field(early_when or '—', TIME_W, DIM)}"
        f"{colorize(DIM, '→')} "
        f"{field(later_slot, SLOT_W)}"
    )
    print(
        f"  {field(later_slot, SLOT_W, GREEN)}"
        f"{field(player_name(later['player'], later['player_id']), NAME_W, GREEN)}"
        f"{field(later_when or '—', TIME_W, DIM)}"
        f"{colorize(DIM, '→')} "
        f"{field(early_slot, SLOT_W)}"
    )


def display(week, league_count, skipped, reports, schedule):
    dirty = [
        (name, problems, timing)
        for name, problems, timing in reports
        if problems or timing
    ]
    week_label = f"Week {week}" if week else "No NFL week"
    extra = f"  ·  {skipped} best ball skipped" if skipped else ""

    print(f"\n{BOLD}LINEUP CHECKER{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"Week:    {week_label}")

    if not dirty:
        print(f"{GREEN}{league_count} leagues · lineups look set{RESET}{extra}")
        print("═" * WIDTH)
        print()
        return

    print(f"{YELLOW}{len(dirty)} of {league_count} leagues need attention{RESET}{extra}")
    print()

    for index, (name, problems, timing) in enumerate(dirty):
        if index:
            print(colorize(DIM, "─" * WIDTH))
            print()
        print(f"{MAGENTA}{BOLD}[!]  {name}{RESET}")

        for i, problem in enumerate(problems):
            if i:
                print()
            print_problem(problem, schedule)

        if timing:
            if problems:
                print()
                print(colorize(DIM, "─" * WIDTH))
            for i, flag in enumerate(timing):
                if i:
                    print()
                print_timing_flag(flag, schedule)
        print()

    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    print(f"\n{DIM}Checking Sleeper lineups for {USERNAME}...{RESET}")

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
    league_ids = [league["league_id"] for league in active]

    print(f"{DIM}Loading live player catalog and rosters...{RESET}")
    try:
        with ThreadPoolExecutor(max_workers=12) as executor:
            players_future = executor.submit(load_players)
            schedule_future = executor.submit(team_schedule, season, week)
            projections_future = executor.submit(load_projections, season, week)
            rosters_future = executor.submit(load_league_data, active)
            matchups_future = executor.submit(fetch_league_matchups, league_ids, week)
            players = players_future.result()
            schedule = schedule_future.result()
            projections = projections_future.result()
            rosters_by_league = rosters_future.result()
            matchups_by_league = matchups_future.result()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load roster data: {error}{RESET}")
        return

    teams_in_week = set(schedule)
    reports = []
    for league in active:
        name = (league.get("name") or league["league_id"]).strip()
        league_id = league["league_id"]
        roster = find_roster(rosters_by_league.get(league_id) or [], user_id)
        if not roster:
            reports.append((name, [{
                "slot": "ROSTER",
                "player_id": "0",
                "player": {},
                "reason": "No roster found",
                "points": None,
                "bench": [],
            }], []))
            continue

        matchup = matchup_for_roster(
            matchups_by_league.get(league_id) or [],
            roster.get("roster_id"),
        )
        roster = apply_matchup_starters(roster, matchup)
        reports.append((
            name,
            check_league(league, roster, players, teams_in_week, projections, schedule),
            check_timing(league, roster, players, schedule),
        ))

    display(week, len(active), skipped, reports, schedule)


if __name__ == "__main__":
    main()
