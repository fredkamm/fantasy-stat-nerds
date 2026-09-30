"""
Title: Standings Checker
Description: Projected season standings if the current week ended right now (H2H + median when enabled).
Usage: python standings.py
"""

import re
import sys
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    CYAN,
    DIM,
    FLEX_ELIGIBLE,
    GREEN,
    RED,
    RESET,
    SKIP_SLOTS,
    SLEEPER,
    USERNAME,
    YELLOW,
    colorize,
    configure_stdout,
    fetch_json,
    field,
    format_points,
    has_median,
    is_best_ball,
    is_dynasty,
    league_median,
    load_bootstrap,
    load_players,
    matchup_for_roster,
    owner_label,
    scoring_week,
    slot_eligible,
)

WIDTH = 56
RANK_W = 4
WHO_W = 16
REC_W = 10
PF_W = 8
PA_W = 8
MAX_W = 8
STRK_W = 6

STREAK_RE = re.compile(r"^(\d+)([WL])$", re.IGNORECASE)


def pick_league(leagues):
    print(f"\n{BOLD}STANDINGS CHECKER{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"Leagues: {len(leagues)}")
    print()
    print(f"{YELLOW}{BOLD}Select a league{RESET}")
    print()
    for index, league in enumerate(leagues, start=1):
        name = (league.get("name") or league["league_id"]).strip()
        print(f"  {CYAN}{BOLD}[{index}]{RESET}  {name}")
    print()

    while True:
        choice = input("League number (Enter to cancel): ").strip()
        if not choice:
            return None
        try:
            number = int(choice)
        except ValueError:
            print(f"{RED}Enter a league number.{RESET}")
            continue
        if not 1 <= number <= len(leagues):
            print(f"{RED}That league doesn't exist.{RESET}")
            continue
        return leagues[number - 1]


def result_vs(score, other):
    """Return 'W', 'L', or 'T' for one comparison."""
    if score > other + 0.05:
        return "W"
    if score < other - 0.05:
        return "L"
    return "T"


def parse_streak(raw):
    """Sleeper streak strings look like '3W' / '2L'."""
    match = STREAK_RE.match(str(raw or "").strip())
    if not match:
        return None, 0
    return match.group(2).upper(), int(match.group(1))


def apply_streak(kind, count, result):
    """Fold one W/L/T into the current streak (ties break it)."""
    if result == "T":
        return None, 0
    if kind == result:
        return kind, count + 1
    return result, 1


def format_streak(kind, count):
    if not kind or count <= 0:
        return ""
    return f"{count}{kind}"


def season_points(settings, key="fpts"):
    """Sleeper stores PF/PA as integer + hundredths decimal fields."""
    whole = float(settings.get(key) or 0)
    dec = float(settings.get(f"{key}_decimal") or 0)
    return whole + dec / 100.0


def week_max_points(matchup, league, players):
    """Optimal starter total from this week's players_points (max PF)."""
    if not matchup:
        return 0.0
    points_by = matchup.get("players_points") or {}
    if not points_by or not players:
        return float(matchup.get("points") or 0)

    slots = [
        slot
        for slot in (league.get("roster_positions") or [])
        if slot not in SKIP_SLOTS
    ]
    pool = []
    for player_id, pts in points_by.items():
        player = players.get(player_id)
        if not player:
            continue
        pool.append((float(pts or 0), player_id, player))

    def slot_priority(slot):
        if slot == "SUPER_FLEX":
            return 2
        if slot in FLEX_ELIGIBLE:
            return 1
        return 0

    used = set()
    total = 0.0
    for slot in sorted(slots, key=slot_priority):
        best = None
        for pts, player_id, player in pool:
            if player_id in used or not slot_eligible(slot, player):
                continue
            if best is None or pts > best[0]:
                best = (pts, player_id)
        if best:
            total += best[0]
            used.add(best[1])
    return total


def week_has_scoring(matchups):
    """True once any live points are on the board (skip 0–0 pre-kickoff ties)."""
    for row in matchups or []:
        if float(row.get("points") or 0) > 0.05:
            return True
        for pts in (row.get("players_points") or {}).values():
            if float(pts or 0) > 0.05:
                return True
    return False


def week_outcomes(matchups, use_median):
    """Map roster_id -> (w, l, t, week_pf, week_pa, results).

    results is an ordered list of 'W'/'L'/'T' for streak (H2H, then median).
    """
    by_id = {row.get("roster_id"): row for row in matchups or []}
    median = league_median(matchups) if use_median else None
    outcomes = {}

    for roster_id, row in by_id.items():
        my_pts = float(row.get("points") or 0)
        wins = losses = ties = 0
        week_pa = 0.0
        results = []

        matchup_id = row.get("matchup_id")
        if matchup_id is not None:
            opp_pts = None
            for other in matchups or []:
                if (
                    other.get("matchup_id") == matchup_id
                    and other.get("roster_id") != roster_id
                ):
                    opp_pts = float(other.get("points") or 0)
                    break
            if opp_pts is not None:
                result = result_vs(my_pts, opp_pts)
                results.append(result)
                if result == "W":
                    wins += 1
                elif result == "L":
                    losses += 1
                else:
                    ties += 1
                week_pa += opp_pts

        if median is not None:
            result = result_vs(my_pts, median)
            results.append(result)
            if result == "W":
                wins += 1
            elif result == "L":
                losses += 1
            else:
                ties += 1
            week_pa += median

        outcomes[roster_id] = (wins, losses, ties, my_pts, week_pa, results)

    return outcomes


def provisional_streak(roster, week_results):
    metadata = roster.get("metadata") or {}
    settings = roster.get("settings") or {}
    # Sleeper keeps the live season streak on metadata (through completed weeks).
    kind, count = parse_streak(metadata.get("streak") or settings.get("streak"))
    for result in week_results:
        kind, count = apply_streak(kind, count, result)
    return format_streak(kind, count)


def build_standings(
    rosters,
    users,
    matchups,
    use_median,
    my_user_id,
    league=None,
    players=None,
    apply_week=True,
):
    outcomes = week_outcomes(matchups, use_median) if apply_week else {}
    show_max = bool(league and is_dynasty(league))
    rows = []

    for roster in rosters or []:
        settings = roster.get("settings") or {}
        roster_id = roster.get("roster_id")
        week_w, week_l, week_t, week_pf, week_pa, week_results = outcomes.get(
            roster_id, (0, 0, 0, 0.0, 0.0, [])
        )

        mine = matchup_for_roster(matchups, roster_id) if apply_week else None
        if apply_week and roster_id not in outcomes:
            week_pf = float((mine or {}).get("points") or 0)

        row = {
            "roster_id": roster_id,
            "label": owner_label(roster, users),
            "wins": int(settings.get("wins") or 0) + week_w,
            "losses": int(settings.get("losses") or 0) + week_l,
            "ties": int(settings.get("ties") or 0) + week_t,
            "pf": season_points(settings, "fpts") + week_pf,
            "pa": season_points(settings, "fpts_against") + week_pa,
            "streak": provisional_streak(roster, week_results),
            "is_me": roster.get("owner_id") == my_user_id,
            "max_pf": None,
        }
        if show_max:
            week_max = week_max_points(mine, league, players) if apply_week else 0.0
            row["max_pf"] = season_points(settings, "ppts") + week_max
        rows.append(row)

    rows.sort(key=lambda r: (-r["wins"], r["losses"], -r["pf"]))
    return rows


def record_text(row):
    if row["ties"]:
        return f"{row['wins']}-{row['losses']}-{row['ties']}"
    return f"{row['wins']}-{row['losses']}"


def streak_color(streak, bold=False):
    if not streak:
        return BOLD if bold else None
    if streak.endswith("W"):
        return f"{GREEN}{BOLD}" if bold else GREEN
    if streak.endswith("L"):
        return f"{RED}{BOLD}" if bold else RED
    return BOLD if bold else None


def playoff_cutoff(league, team_count):
    """Number of playoff berths from league settings (None = no cut line)."""
    raw = (league.get("settings") or {}).get("playoff_teams")
    try:
        berths = int(raw)
    except (TypeError, ValueError):
        return None
    if berths <= 0 or berths >= team_count:
        return None
    return berths


def display(league, rows):
    name = (league.get("name") or league["league_id"]).strip()
    cutoff = playoff_cutoff(league, len(rows))
    show_max = is_dynasty(league)
    width = WIDTH + (MAX_W if show_max else 0)

    print()
    print(f"{BOLD}STANDINGS CHECKER{RESET}")
    print("═" * width)
    print(f"User:    {USERNAME}")
    print(f"League:  {name}")
    print()

    header = (
        f"{field('#', RANK_W, DIM)}"
        f"{field('MANAGER', WHO_W, DIM)}"
        f"{field('W-L', REC_W, DIM, align='>')}"
        f"{field('PF', PF_W, DIM, align='>')}"
    )
    if show_max:
        header += f"{field('MAX', MAX_W, DIM, align='>')}"
    header += (
        f"{field('PA', PA_W, DIM, align='>')}"
        f"{field('STRK', STRK_W, DIM, align='>')}"
    )
    print(header)
    print(colorize(DIM, "─" * width))

    for rank, row in enumerate(rows, start=1):
        if cutoff and rank == cutoff + 1:
            label = " playoff cut "
            pad = max(0, width - len(label))
            left = pad // 2
            right = pad - left
            print(colorize(DIM, f"{'─' * left}{label}{'─' * right}"))

        style = BOLD if row["is_me"] else None
        streak = row["streak"]
        line = (
            f"{field(str(rank), RANK_W, style)}"
            f"{field(row['label'], WHO_W, style)}"
            f"{field(record_text(row), REC_W, style, align='>')}"
            f"{field(format_points(row['pf']), PF_W, style, align='>')}"
        )
        if show_max:
            line += f"{field(format_points(row['max_pf']), MAX_W, style, align='>')}"
        line += (
            f"{field(format_points(row['pa']), PA_W, style, align='>')}"
            f"{field(streak, STRK_W, streak_color(streak, bold=row['is_me']), align='>')}"
        )
        print(line)

    print("═" * width)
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
    week = scoring_week(state)
    season = state.get("league_season") or state.get("season")

    roster_leagues = [league for league in leagues or [] if not is_best_ball(league)]
    if not roster_leagues:
        print(f"\n{YELLOW}No roster leagues for {season}.{RESET}")
        return

    league = pick_league(roster_leagues)
    if not league:
        print(f"\n{DIM}Cancelled.{RESET}\n")
        return

    league_id = league["league_id"]
    use_median = has_median(league)
    show_max = is_dynasty(league)

    try:
        matchups = fetch_json(f"{SLEEPER}/league/{league_id}/matchups/{week}", bust=True) or []
        users = fetch_json(f"{SLEEPER}/league/{league_id}/users", bust=True) or []
        rosters = fetch_json(f"{SLEEPER}/league/{league_id}/rosters", bust=True) or []
        players = load_players() if show_max else None
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load standings data: {error}{RESET}")
        return

    apply_week = week_has_scoring(matchups)
    rows = build_standings(
        rosters,
        users,
        matchups,
        use_median,
        user_id,
        league=league,
        players=players,
        apply_week=apply_week,
    )
    display(league, rows)


if __name__ == "__main__":
    main()