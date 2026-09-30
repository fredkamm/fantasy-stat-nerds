"""
Title: Gameday
Description: Lists my players and my opponents' players with NFL games on a given date, per Sleeper league.
Usage: python gameday.py [--date YYYY-MM-DD]
"""

import argparse
import sys
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    CYAN,
    DIM,
    GREEN,
    MAGENTA,
    RED,
    RESET,
    USERNAME,
    YELLOW,
    bench_ids,
    colorize,
    configure_stdout,
    current_week,
    fetch_league_matchups,
    fetch_league_users,
    field,
    find_opponent,
    find_roster,
    format_points,
    game_has_started,
    game_is_live,
    is_best_ball,
    kickoff_ms,
    load_bootstrap,
    load_league_data,
    load_players,
    load_projections,
    load_week_stats,
    matchup_for_roster,
    matchup_parts,
    owner_label,
    played_this_week,
    player_name,
    player_team,
    projected_points,
    slot_label,
    starting_slots,
    team_schedule,
    week_roster,
)

SLOT_W, NAME_W, TEAM_W, OPP_W, TIME_W = 8, 24, 5, 5, 12
PROJ_W, SCORE_W, WIDTH = 6, 6, 76
BENCH_SLOTS = frozenset({"BN", "TAXI"})

RULED_OUT_INJURY = {"out", "ir", "pup", "sus", "na", "cov", "dnr"}


def is_ruled_out(player, player_id, week_stats):
    if not player or played_this_week(player_id, week_stats):
        return False
    injury = (player.get("injury_status") or "").strip().lower()
    if injury in RULED_OUT_INJURY:
        return True
    status = (player.get("status") or "").strip().lower()
    if status in {"inactive", "injured reserve", "non football injury"}:
        return True
    return player.get("active") is False


def format_projection(points):
    text = format_points(points)
    if not text:
        return field("—", PROJ_W, DIM, align=">")
    return field(text, PROJ_W, align=">")


def format_score(points, *, live=False):
    if points is None:
        return field("", SCORE_W)
    text = format_points(points) or "0.0"
    return field(text, SCORE_W, GREEN if live else None, align=">")


def parse_args():
    parser = argparse.ArgumentParser(description="Sleeper gameday slate by league.")
    parser.add_argument(
        "--date",
        dest="target_date",
        metavar="YYYY-MM-DD",
        help="Slate date (default: today)",
    )
    return parser.parse_args()


def resolve_target_date(raw):
    if not raw:
        return date.today()
    try:
        return date.fromisoformat(raw)
    except ValueError as error:
        raise SystemExit(f"Invalid --date {raw!r}; use YYYY-MM-DD") from error


def slate_day(info):
    if not info:
        return None
    if info.get("day"):
        return str(info["day"])[:10]
    date_time = info.get("date_time")
    if date_time:
        try:
            text = str(date_time).replace("Z", "+00:00")
            moment = datetime.fromisoformat(text)
            if moment.tzinfo is None:
                moment = moment.replace(tzinfo=timezone.utc)
            return moment.astimezone().date().isoformat()
        except ValueError:
            pass
    start = info.get("start_time")
    if isinstance(start, (int, float)) and start > 0:
        return datetime.fromtimestamp(start / 1000.0).date().isoformat()
    return None


def teams_playing_on(schedule, target):
    day = target.isoformat()
    return {
        team
        for team, info in (schedule or {}).items()
        if slate_day(info) == day and not info.get("is_over")
    }


def actual_points(player_id, points_map, team, schedule):
    if not game_has_started(team, schedule):
        return None
    value = (points_map or {}).get(player_id)
    return float(value) if isinstance(value, (int, float)) else 0.0


def players_points(matchups, roster):
    if not roster:
        return {}
    matchup = matchup_for_roster(matchups, roster.get("roster_id"))
    return (matchup or {}).get("players_points") or {}


def player_rows(
    league,
    roster,
    players,
    playing_teams,
    projections,
    schedule,
    points_map=None,
    week_stats=None,
    *,
    starters_only=False,
):
    if not roster:
        return []

    scoring = league.get("scoring_settings") or {}
    slots = starting_slots(league, roster)
    starter_ids = {
        player_id for _, player_id in slots if player_id and player_id != "0"
    }
    points_map = points_map or {}
    rows = []
    seen = set()

    def add_row(slot, player_id):
        if not player_id or player_id == "0" or player_id in seen:
            return
        player = players.get(player_id) or {}
        if is_ruled_out(player, player_id, week_stats):
            return
        team = player_team(player)
        if team not in playing_teams:
            return
        seen.add(player_id)
        opponent, when = matchup_parts(team, schedule)
        rows.append({
            "slot": slot,
            "player_id": player_id,
            "player": player,
            "team": team,
            "opponent": opponent,
            "when": when,
            "proj": projected_points(player_id, player, projections, scoring),
            "score": actual_points(player_id, points_map, team, schedule),
            "kickoff": kickoff_ms(team, schedule),
            "live": game_is_live(team, schedule),
        })

    for slot, player_id in slots:
        add_row(slot, player_id)

    if not starters_only:
        for player_id in bench_ids(roster, starter_ids):
            add_row("BN", player_id)
        for player_id in roster.get("taxi") or []:
            add_row("TAXI", player_id)

    rows.sort(key=lambda row: (
        row["slot"] in BENCH_SLOTS,
        row["kickoff"] is None,
        row["kickoff"] or 0,
        player_name(row["player"], row["player_id"]).lower(),
    ))
    return rows


def format_record(roster):
    if not roster:
        return ""
    settings = roster.get("settings") or {}
    wins, losses = settings.get("wins"), settings.get("losses")
    if not isinstance(wins, (int, float)) or not isinstance(losses, (int, float)):
        return ""
    ties = settings.get("ties") or 0
    if isinstance(ties, (int, float)) and ties:
        return f"{int(wins)}-{int(losses)}-{int(ties)}"
    return f"{int(wins)}-{int(losses)}"


def print_row(row):
    slot = row["slot"]
    print(
        f"  {field(slot_label(slot), SLOT_W, DIM if slot in BENCH_SLOTS else GREEN)}"
        f"{field(player_name(row['player'], row['player_id']), NAME_W)}"
        f"{field(row['team'] or '—', TEAM_W, DIM)}"
        f"{field(row['opponent'], OPP_W, CYAN if row['opponent'] == 'BYE' else DIM)}"
        f"{field(row['when'], TIME_W, GREEN if row['when'] == 'live' else DIM)}"
        f"{format_projection(row['proj'])}"
        f"{format_score(row['score'], live=row['live'])}"
    )


def print_section(title, rows, empty_label, *, record=""):
    heading = f"{BOLD}{title}{RESET}"
    if record:
        heading += f"  {colorize(DIM, record)}"
    print(f"  {heading}")
    if not rows:
        print(f"  {DIM}{empty_label}{RESET}")
        return
    for row in rows:
        print_row(row)


def format_date_label(target):
    try:
        return target.strftime("%a %b %-d, %Y")
    except ValueError:
        return target.strftime("%a %b %d, %Y").replace(" 0", " ")


def display(target, week, reports):
    print(f"\n{BOLD}GAMEDAY{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"Date:    {format_date_label(target)}")
    print(f"Week:    {f'Week {week}' if week else 'No NFL week'}")
    print(f"Leagues: {len(reports)}")
    print()

    for index, report in enumerate(reports):
        if index:
            print(colorize(DIM, "─" * WIDTH))
            print()

        print(f"{MAGENTA}{BOLD}{report['name']}{RESET}")
        print()

        mine, opponent = report["mine"], report["opponent"]
        if not mine and not opponent:
            print(f"  {DIM}no players playing today{RESET}")
            print()
            continue

        print_section("YOU", mine, "no players playing today", record=report["my_record"])
        print()
        print_section(
            report["opponent_name"] or "Opponent",
            opponent,
            "no players playing today",
            record=report["opp_record"],
        )
        print()

    print("═" * WIDTH)
    print()


def main():
    configure_stdout()
    target = resolve_target_date(parse_args().target_date)
    print(f"\n{DIM}Loading Sleeper gameday for {USERNAME} ({target.isoformat()})...{RESET}")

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

    try:
        with ThreadPoolExecutor(max_workers=12) as executor:
            players_future = executor.submit(load_players)
            schedule_future = executor.submit(team_schedule, season, week)
            projections_future = executor.submit(load_projections, season, week)
            stats_future = executor.submit(load_week_stats, season, week)
            rosters_future = executor.submit(load_league_data, active)
            matchups_future = executor.submit(fetch_league_matchups, league_ids, week)
            users_future = executor.submit(fetch_league_users, league_ids)
            players = players_future.result()
            schedule = schedule_future.result()
            projections = projections_future.result()
            week_stats = stats_future.result()
            rosters_by_league = rosters_future.result()
            matchups_by = matchups_future.result()
            users_by = users_future.result()
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load gameday data: {error}{RESET}")
        return

    playing_teams = teams_playing_on(schedule, target)
    reports = []
    for league in active:
        league_id = league["league_id"]
        rosters = rosters_by_league.get(league_id) or []
        matchups = matchups_by.get(league_id) or []
        users = users_by.get(league_id) or []

        my_roster = week_roster(find_roster(rosters, user_id), matchups)
        opp_roster, _ = find_opponent(matchups, my_roster, rosters)
        opp_roster = week_roster(opp_roster, matchups)

        reports.append({
            "name": (league.get("name") or league_id).strip(),
            "opponent_name": owner_label(opp_roster, users) if opp_roster else None,
            "my_record": format_record(my_roster),
            "opp_record": format_record(opp_roster),
            "mine": player_rows(
                league, my_roster, players, playing_teams, projections, schedule,
                players_points(matchups, my_roster), week_stats,
            ),
            "opponent": player_rows(
                league, opp_roster, players, playing_teams, projections, schedule,
                players_points(matchups, opp_roster), week_stats,
                starters_only=True,
            ),
        })

    if skipped:
        print(f"{DIM}Skipping {skipped} best ball league(s).{RESET}")

    display(target, week, reports)


if __name__ == "__main__":
    main()
