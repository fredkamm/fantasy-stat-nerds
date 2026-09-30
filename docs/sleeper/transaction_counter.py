"""
Title: Transaction Counter
Description: Pick a league and count each manager's completed add transactions (waiver / free agent) for the season — useful for $1-per-add fees.
Usage: python transaction_counter.py
"""

import sys
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sleeper import (
    BOLD,
    DIM,
    RED,
    RESET,
    USERNAME,
    YELLOW,
    colorize,
    configure_stdout,
    count_adds_by_owner,
    fetch_league_users,
    field,
    is_my_roster,
    leagues_for_rosters,
    load_bootstrap,
    load_league_data,
    load_league_transactions,
    owner_label,
    pick_league,
    roster_owner_map,
)

WIDTH = 44
WHO_W, TXN_W = 20, 8


def build_rows(rosters, users, counts, my_user_id):
    rows = []
    for roster in rosters or []:
        owner_id = roster.get("owner_id")
        if not owner_id:
            continue
        rows.append(
            {
                "label": owner_label(roster, users),
                "txns": int(counts.get(owner_id, 0)),
                "is_me": is_my_roster(roster, my_user_id),
            }
        )
    rows.sort(key=lambda row: (-row["txns"], row["label"].lower()))
    return rows


def display(league, season, rows):
    name = (league.get("name") or league["league_id"]).strip()
    total = sum(row["txns"] for row in rows)

    print()
    print(f"{BOLD}TRANSACTION COUNTER{RESET}")
    print("═" * WIDTH)
    print(f"User:    {USERNAME}")
    print(f"League:  {name}")
    print(f"Season:  {season}")
    print()
    print(f"{field('MANAGER', WHO_W, DIM)}{field('TXNS', TXN_W, DIM, align='>')}")
    print(colorize(DIM, "─" * WIDTH))

    for row in rows:
        style = BOLD if row["is_me"] else None
        print(
            f"{field(row['label'], WHO_W, style)}"
            f"{field(str(row['txns']), TXN_W, style, align='>')}"
        )

    print(colorize(DIM, "─" * WIDTH))
    print(
        f"{field('TOTAL', WHO_W, BOLD)}"
        f"{field(str(total), TXN_W, BOLD, align='>')}"
    )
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

    season = state.get("league_season") or state.get("season") or "?"
    active = leagues_for_rosters(leagues)
    if not active:
        print(f"\n{YELLOW}No roster leagues for {season}.{RESET}")
        return

    league = pick_league(active, "TRANSACTION COUNTER", WIDTH)
    if not league:
        print(f"\n{DIM}Cancelled.{RESET}\n")
        return

    league_id = league["league_id"]
    print(f"\n{DIM}Loading transactions for {(league.get('name') or league_id).strip()}...{RESET}")

    try:
        users = fetch_league_users([league_id]).get(league_id) or []
        rosters = load_league_data([league]).get(league_id) or []
        transactions = load_league_transactions(league_id, max_week=18)
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        print(f"\n{RED}Could not load transaction data: {error}{RESET}")
        return

    counts = count_adds_by_owner(transactions, roster_owner_map(rosters))
    rows = build_rows(rosters, users, counts, user["user_id"])
    display(league, season, rows)


if __name__ == "__main__":
    main()
