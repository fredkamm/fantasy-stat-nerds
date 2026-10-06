"""Shared Sleeper helpers for all scripts in this folder.

Sections (search for `# ---`):
  Config, Terminal, Roster constants, Cache/stdout, Display,
  HTTP cache, League checks, Owners/rosters, API loaders,
  Schedule (kickoff/live), Scoring, Player helpers, Matchups/starters,
  FAAB / transactions.

When adding helpers, put them under the matching `# ---` section and keep
this list in sync. Do not invent new top-level sections without updating
both the banner and this map.
"""

import json
import os
import re
import shutil
import statistics
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path

# Scripts/ on path so env_load works when CLIs add only sleeper/ to sys.path.
_SCRIPTS_ROOT = Path(__file__).resolve().parent.parent
if str(_SCRIPTS_ROOT) not in sys.path:
    sys.path.insert(0, str(_SCRIPTS_ROOT))
from env_load import load_env  # noqa: E402

load_env()


# --- Config ------------------------------------------------------------
USERNAME = (os.environ.get("SLEEPER_USERNAME") or "").strip()
SLEEPER = "https://api.sleeper.app/v1"
USER_AGENT = "Mozilla/5.0 Python Sleeper Tools"
TIMEOUT = 15
PLAYERS_TIMEOUT = 120
CACHE_DIR = Path(__file__).parent / ".cache"
# Live roster / matchup / player-catalog calls always hit the network.
# Other payloads use disk cache for speed; TTLs below. Scripts no longer wipe
# .cache on exit — that forced a full ~14MB players redownload every run
# (players are still written to disk as an offline fallback only).
PLAYERS_TTL = 5 * 60
PROJECTIONS_TTL = 30 * 60
SCORES_TTL = 15 * 60
TRENDING_TTL = 30 * 60
RESEARCH_TTL = 30 * 60
SEASON_STATS_TTL = 12 * 60 * 60
STATE_TTL = 5 * 60
ROSTERS_FALLBACK_TTL = 24 * 60 * 60
CACHE_PATH = CACHE_DIR / "sleeper_players.json"
ANSI = re.compile(r"\033\[[0-9;]*m")

# Terminal colors — import these instead of redefining per script.
# --- Terminal ------------------------------------------------------------
RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[2m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
CYAN = "\033[96m"
MAGENTA = "\033[95m"
RED = "\033[91m"
ORANGE = "\033[38;5;208m"
ROSE = "\033[38;5;203m"

# --- Roster / scoring constants ----------------------------------------
SKIP_SLOTS = {"BN", "IR", "TAXI"}
SKIP_PROJ_STATS = {"gp"}
SKILL_POSITIONS = frozenset({"QB", "RB", "WR", "TE"})

# Hard injury labels for lineup flags. Soft (Q/D) is opt-in per script.
HARD_INJURY = {
    "out": "Out",
    "ir": "IR",
    "pup": "PUP",
    "sus": "Suspended",
    "na": "Inactive",
    "cov": "COVID",
    "dnr": "DNR",
}
SOFT_INJURY = {
    "doubtful": "Doubtful",
    "questionable": "Questionable",
}
UNPLAYABLE_INJURY = frozenset(HARD_INJURY)
ALWAYS_FLAG_REASONS = frozenset({"empty", "Bye", "No NFL team", "Unknown player"})

# Week-stats keys that prove a player entered the game (mid-game outs).
PLAYED_STAT_KEYS = (
    "gp", "gms_active", "off_snp", "def_snp", "st_snp",
    "rush_att", "pass_att", "rec", "rec_tgt",
)

POSITION_REC_BONUS = {
    "TE": "bonus_rec_te",
    "WR": "bonus_rec_wr",
    "RB": "bonus_rec_rb",
}
FLEX_ELIGIBLE = {
    "FLEX": {"RB", "WR", "TE"},
    "SUPER_FLEX": {"QB", "RB", "WR", "TE"},
    "REC_FLEX": {"WR", "TE"},
    "WRRB_FLEX": {"WR", "RB"},
    "IDP_FLEX": {
        "DL", "LB", "DB", "DE", "DT", "CB", "S", "FS", "SS",
        "ILB", "OLB", "NT", "EDR",
    },
}

# --- Cache / stdout ----------------------------------------------------

def clear_cache():
    for path in (CACHE_DIR, Path(__file__).parent / "__pycache__"):
        if path.exists():
            shutil.rmtree(path, ignore_errors=True)

def configure_stdout():
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

# --- Display helpers ---------------------------------------------------

def colorize(color, text):
    if not text or not color:
        return text
    return f"{color}{text}{RESET}"

def visible_len(text):
    return len(ANSI.sub("", text or ""))

def pad(text, width, align="<"):
    text = text or ""
    extra = width - visible_len(text)
    if extra <= 0:
        return text
    if align == ">":
        return " " * extra + text
    return text + " " * extra

def field(text, width, color=None, align="<"):
    """Fixed-width cell with optional ANSI color (ellipsis when too long)."""
    plain = str(text or "")
    if len(plain) > width:
        plain = plain[: max(0, width - 1)] + "…"
    if align == ">":
        plain = plain.rjust(width)
        content = plain.lstrip(" ")
        left = width - len(content)
        painted = colorize(color, content) if color and content else content
        return (" " * left) + painted
    plain = plain.ljust(width)
    content = plain.rstrip(" ")
    right = width - len(content)
    painted = colorize(color, content) if color and content else content
    return painted + (" " * right)

def slot_label(slot):
    if slot == "SUPER_FLEX":
        return "SF"
    return slot or ""

def pick_league(leagues, title, width=48):
    """Interactive league picker. Returns chosen league or None if cancelled."""
    print(f"\n{BOLD}{title}{RESET}")
    print("═" * width)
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

# --- HTTP + disk cache -------------------------------------------------

def fetch_json(url, timeout=TIMEOUT, *, bust=False):
    if bust:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}_={int(time.time() * 1000)}"
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
        },
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))

def _read_cache(path, ttl_seconds):
    if not path.exists():
        return None
    age = time.time() - path.stat().st_mtime
    if age >= ttl_seconds:
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None

def _write_cache(path, data):
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data), encoding="utf-8")

def fetch_json_cached(url, cache_path, ttl_seconds, timeout=TIMEOUT):
    cached = _read_cache(cache_path, ttl_seconds)
    if cached is not None:
        return cached
    data = fetch_json(url, timeout=timeout)
    _write_cache(cache_path, data)
    return data

# --- League type checks ------------------------------------------------

def is_best_ball(league):
    return bool((league.get("settings") or {}).get("best_ball"))

def is_dynasty(league):
    return (league.get("settings") or {}).get("type") == 2

def league_is_superflex(league):
    positions = league.get("roster_positions") or []
    return "SUPER_FLEX" in positions or positions.count("QB") >= 2

def leagues_for_rosters(leagues):
    return [league for league in leagues if not is_best_ball(league)]

# --- Owners / rosters --------------------------------------------------

def owner_label(roster, users):
    """Sleeper @handle for a roster owner (never team_name)."""
    if not roster:
        return "@unknown"
    owner_id = roster.get("owner_id")
    for user in users or []:
        if user.get("user_id") == owner_id:
            name = user.get("display_name") or user.get("username") or "unknown"
            return f"@{str(name).lstrip('@')}"
    return "@unknown"

def is_my_roster(roster, user_id):
    if not roster or not user_id:
        return False
    if roster.get("owner_id") == user_id:
        return True
    return user_id in (roster.get("co_owners") or [])

def find_roster(rosters, user_id):
    for roster in rosters:
        if roster.get("owner_id") == user_id:
            return roster
        if user_id in (roster.get("co_owners") or []):
            return roster
    return None

def find_roster_by_id(rosters, roster_id):
    for roster in rosters or []:
        if roster.get("roster_id") == roster_id:
            return roster
    return None

def roster_owner_map(rosters):
    """roster_id -> owner user_id."""
    mapping = {}
    for roster in rosters or []:
        roster_id = roster.get("roster_id")
        owner_id = roster.get("owner_id")
        if roster_id is not None and owner_id:
            mapping[roster_id] = owner_id
    return mapping

def main_roster_capacity(league):
    """Starter + bench slots (IR/taxi are separate pools)."""
    return sum(
        1
        for slot in (league.get("roster_positions") or [])
        if slot not in {"IR", "TAXI"}
    )

def open_roster_slots(league, roster):
    """Empty starter/bench spots — room to add without a drop."""
    capacity = main_roster_capacity(league)
    if not capacity or not roster:
        return 0
    reserve = {
        pid for pid in (roster.get("reserve") or [])
        if pid and pid != "0"
    }
    taxi = {
        pid for pid in (roster.get("taxi") or [])
        if pid and pid != "0"
    }
    active = [
        pid
        for pid in (roster.get("players") or [])
        if pid and pid != "0" and pid not in reserve and pid not in taxi
    ]
    return max(0, capacity - len(active))

def rostered_ids(rosters):
    ids = set()
    for roster in rosters or []:
        for player_id in roster.get("players") or []:
            if player_id and player_id != "0":
                ids.add(player_id)
    return ids

def position_demand(league):
    """Soft slot demand by skill position (flex slots split evenly)."""
    demand = defaultdict(float)
    for slot in league.get("roster_positions") or []:
        if slot in SKIP_SLOTS:
            continue
        if slot in FLEX_ELIGIBLE:
            eligible = FLEX_ELIGIBLE[slot] & SKILL_POSITIONS
            if not eligible:
                continue
            share = 1.0 / len(eligible)
            for pos in eligible:
                demand[pos] += share
        elif slot in SKILL_POSITIONS:
            demand[slot] += 1.0
    return demand

# --- API loaders -------------------------------------------------------

def load_players(fresh=True):
    """Load NFL player catalog (injury_status, teams, etc.).

    Always hits Sleeper by default. Disk cache is only used as a fallback
    when the network request fails (or if you pass fresh=False).
    """
    if not fresh:
        cached = _read_cache(CACHE_PATH, PLAYERS_TTL)
        if cached is not None:
            return cached

    try:
        players = fetch_json(
            f"{SLEEPER}/players/nfl", timeout=PLAYERS_TIMEOUT, bust=True
        )
        _write_cache(CACHE_PATH, players)
        return players
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        cached = _read_cache(CACHE_PATH, PLAYERS_TTL * 12)
        if cached is not None:
            return cached
        raise

def load_nfl_state():
    cache_path = CACHE_DIR / "sleeper_state_nfl.json"
    return fetch_json_cached(f"{SLEEPER}/state/nfl", cache_path, STATE_TTL)

def current_week(state):
    """Sleeper display week (can lag a day after the slate ends)."""
    week = state.get("display_week") or state.get("week")
    return int(week) if week else None

def scoring_week(state):
    """Live NFL slate week for matchups / provisional standings.

    Prefer leg/week over display_week — after MNF, Sleeper advances week/leg
    while display_week often stays on the finished slate until Wednesday.
    Using display_week then would re-count a week already baked into records.
    """
    week = state.get("leg") or state.get("week") or state.get("display_week")
    return int(week) if week else None

def planning_week(state, today=None):
    """Week for next-week prep (waivers, etc.).

    Sleeper usually keeps display_week on the just-finished slate until
    Wednesday. Planning starts Tuesday (day after MNF), so bump ahead then.
    """
    week = current_week(state)
    if not week:
        return week
    today = today or date.today()
    if today.weekday() == 1:  # Tuesday
        return week + 1
    return week

def load_user(username=None):
    username = (username or USERNAME or "").strip()
    if not username:
        raise RuntimeError(
            "SLEEPER_USERNAME is not set. Copy .env.example to .env and set it."
        )
    return fetch_json(f"{SLEEPER}/user/{username}")

def load_user_leagues(user_id, season):
    return fetch_json(f"{SLEEPER}/user/{user_id}/leagues/nfl/{season}") or []

def load_bootstrap(username=None):
    username = (username or USERNAME or "").strip()
    if not username:
        raise RuntimeError(
            "SLEEPER_USERNAME is not set. Copy .env.example to .env and set it."
        )
    with ThreadPoolExecutor(max_workers=3) as executor:
        state_future = executor.submit(load_nfl_state)
        user_future = executor.submit(load_user, username)
        state = state_future.result()
        user = user_future.result()
    if not user or not user.get("user_id"):
        return state, user, []
    season = state.get("league_season") or state.get("season")
    leagues = load_user_leagues(user["user_id"], season)
    return state, user, leagues

def load_projections(season, week):
    if not season or not week:
        return {}
    cache_path = CACHE_DIR / f"sleeper_projections_{season}_w{week}.json"
    try:
        return fetch_json_cached(
            f"{SLEEPER}/projections/nfl/regular/{season}/{week}",
            cache_path,
            PROJECTIONS_TTL,
        ) or {}
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        cached = _read_cache(cache_path, PROJECTIONS_TTL * 4)
        return cached or {}

def load_week_scores(season, week):
    if not season or not week:
        return []
    cache_path = CACHE_DIR / f"sleeper_scores_{season}_w{week}.json"
    try:
        return fetch_json_cached(
            f"{SLEEPER}/scores/nfl/regular/{season}/{week}",
            cache_path,
            SCORES_TTL,
        ) or []
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        cached = _read_cache(cache_path, SCORES_TTL * 4)
        return cached or []

def load_research(season, week, season_type="regular"):
    if not season:
        return {}
    stype = (season_type or "regular").lower()
    if stype not in {"regular", "post", "pre", "off"}:
        stype = "regular"
    parts = [stype, str(season)]
    if week:
        parts.append(str(week))
    cache_path = CACHE_DIR / f"sleeper_research_{'_'.join(parts)}.json"
    url = f"https://api.sleeper.app/players/nfl/research/{'/'.join(parts)}"
    try:
        data = fetch_json_cached(url, cache_path, RESEARCH_TTL) or {}
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        data = _read_cache(cache_path, RESEARCH_TTL * 4) or {}
    owned = {}
    if not isinstance(data, dict):
        return owned
    for player_id, row in data.items():
        if isinstance(row, dict) and isinstance(row.get("owned"), (int, float)):
            owned[str(player_id)] = row["owned"]
    return owned

def load_trending(lookback_hours=24, limit=100):
    cache_path = CACHE_DIR / f"sleeper_trending_add_{lookback_hours}_{limit}.json"
    try:
        rows = fetch_json_cached(
            f"{SLEEPER}/players/nfl/trending/add"
            f"?lookback_hours={lookback_hours}&limit={limit}",
            cache_path,
            TRENDING_TTL,
        ) or []
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        rows = _read_cache(cache_path, TRENDING_TTL * 4) or []
    return {
        row["player_id"]: row.get("count") or 0
        for row in rows
        if row.get("player_id")
    }

def load_week_stats(season, week):
    """Per-player stats for one regular-season week."""
    if not season or not week:
        return {}
    cache_path = CACHE_DIR / f"sleeper_week_stats_{season}_w{week}.json"
    try:
        return fetch_json_cached(
            f"{SLEEPER}/stats/nfl/regular/{season}/{week}",
            cache_path,
            SEASON_STATS_TTL,
            timeout=PLAYERS_TIMEOUT,
        ) or {}
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        cached = _read_cache(cache_path, SEASON_STATS_TTL * 4)
        return cached or {}

def load_recent_week_stats(season, planning_week, lookback=3):
    """Load up to `lookback` completed weeks before the planning week."""
    if not season or not planning_week:
        return {}
    last = int(planning_week) - 1
    if last < 1:
        return {}
    first = max(1, last - lookback + 1)
    weeks = list(range(first, last + 1))
    if not weeks:
        return {}

    def fetch_one(week):
        return week, load_week_stats(season, week)

    with ThreadPoolExecutor(max_workers=min(4, len(weeks))) as executor:
        pairs = list(executor.map(fetch_one, weeks))
    return dict(pairs)

def should_fetch_season_stats(state):
    season_type = (state.get("season_type") or "").lower()
    if season_type == "pre":
        return False
    week = state.get("display_week") or state.get("week") or state.get("leg") or 0
    if week >= 2:
        return True
    if week < 1:
        return False
    start = state.get("season_start_date")
    if not start:
        return week >= 1
    try:
        start_date = date.fromisoformat(str(start)[:10])
    except ValueError:
        return week >= 1
    return datetime.now(timezone.utc).date() >= start_date

def load_season_stats(season, state=None):
    if not season:
        return {}
    if state is not None and not should_fetch_season_stats(state):
        return {}
    cache_path = CACHE_DIR / f"sleeper_season_stats_{season}.json"
    try:
        return fetch_json_cached(
            f"{SLEEPER}/stats/nfl/regular/{season}",
            cache_path,
            SEASON_STATS_TTL,
            timeout=PLAYERS_TIMEOUT,
        ) or {}
    except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
        cached = _read_cache(cache_path, SEASON_STATS_TTL * 4)
        return cached or {}

def fetch_league_users(league_ids, max_workers=12):
    if not league_ids:
        return {}

    def fetch_one(league_id):
        return league_id, fetch_json(f"{SLEEPER}/league/{league_id}/users") or []

    workers = min(max_workers, len(league_ids))
    users_by = {}
    with ThreadPoolExecutor(max_workers=workers) as executor:
        for league_id, users in executor.map(fetch_one, league_ids):
            users_by[league_id] = users
    return users_by

def fetch_league_rosters(league_ids, max_workers=12, fresh=True):
    """Load league rosters. Defaults to live fetches so IR/bench moves show up."""
    if not league_ids:
        return {}

    def fetch_one(league_id):
        cache_path = CACHE_DIR / f"sleeper_rosters_{league_id}.json"
        if not fresh:
            cached = _read_cache(cache_path, ROSTERS_FALLBACK_TTL)
            if cached is not None:
                return league_id, cached
        try:
            data = fetch_json(
                f"{SLEEPER}/league/{league_id}/rosters", bust=True
            )
            _write_cache(cache_path, data)
            return league_id, data
        except (OSError, TimeoutError, json.JSONDecodeError, urllib.error.URLError):
            cached = _read_cache(cache_path, ROSTERS_FALLBACK_TTL)
            if cached is not None:
                return league_id, cached
            raise

    workers = min(max_workers, len(league_ids))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        pairs = list(executor.map(fetch_one, league_ids))
    return dict(pairs)

def load_league_data(leagues, max_workers=12, fresh=True):
    league_ids = [
        league["league_id"]
        for league in leagues_for_rosters(leagues)
    ]
    return fetch_league_rosters(league_ids, max_workers=max_workers, fresh=fresh)

def fetch_league_matchups(league_ids, week, max_workers=12):
    """Load week matchups for each league in parallel."""
    if not league_ids or not week:
        return {}

    def fetch_one(league_id):
        return league_id, fetch_json(
            f"{SLEEPER}/league/{league_id}/matchups/{week}", bust=True
        ) or []

    workers = min(max_workers, len(league_ids))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        return dict(executor.map(fetch_one, league_ids))

# --- Schedule / kickoff ------------------------------------------------

def team_schedule(season, week):
    """Map team abbr -> opponent, home/away, kickoff, and slate day for the week."""
    schedule = {}
    for game in load_week_scores(season, week):
        meta = game.get("metadata") or {}
        if meta.get("canceled"):
            continue
        home = meta.get("home_team")
        away = meta.get("away_team")
        day = meta.get("day")
        info = {
            "start_time": game.get("start_time"),
            "date_time": meta.get("date_time"),
            "status": game.get("status"),
            "is_over": bool(meta.get("is_over")),
            "is_in_progress": bool(meta.get("is_in_progress")),
            "has_started": bool(
                meta.get("has_started")
                or meta.get("is_in_progress")
                or meta.get("is_over")
            ),
        }
        if day:
            info["day"] = str(day)[:10]
        if home:
            schedule[home] = {**info, "opponent": away, "home": True}
        if away:
            schedule[away] = {**info, "opponent": home, "home": False}
    return schedule

def format_kickoff(start_time=None, date_time=None):
    """Local kickoff like 'Sun 1:00pm'."""
    moment = None
    if date_time:
        try:
            text = str(date_time).replace("Z", "+00:00")
            moment = datetime.fromisoformat(text)
            if moment.tzinfo is None:
                moment = moment.replace(tzinfo=timezone.utc)
            moment = moment.astimezone()
        except ValueError:
            moment = None
    if moment is None and isinstance(start_time, (int, float)) and start_time > 0:
        moment = datetime.fromtimestamp(start_time / 1000.0)
    if moment is None:
        return ""
    day = moment.strftime("%a")
    hour = moment.strftime("%I").lstrip("0") or "12"
    return f"{day} {hour}:{moment.strftime('%M')}{moment.strftime('%p').lower()}"

def matchup_parts(team, schedule):
    """Return (opponent_label, kickoff) e.g. ('@TB', 'Sun 1:00pm') or ('BYE', '')."""
    if not team or not schedule:
        return "", ""
    info = schedule.get(team)
    if not info:
        return "BYE", ""
    opp = info.get("opponent") or "?"
    opponent = opp if info.get("home") else f"@{opp}"
    if info.get("is_over"):
        when = "final"
    elif info.get("is_in_progress"):
        when = "live"
    else:
        when = format_kickoff(info.get("start_time"), info.get("date_time"))
    return opponent, when

def schedule_info(team, schedule):
    """Schedule row for a team abbr, or None."""
    if not team or not schedule:
        return None
    return schedule.get(team)

def kickoff_ms(team, schedule):
    """Epoch ms kickoff, or None when unknown / bye."""
    info = schedule_info(team, schedule)
    if not info:
        return None
    start = info.get("start_time")
    if isinstance(start, (int, float)) and start > 0:
        return int(start)
    date_time = info.get("date_time")
    if not date_time:
        return None
    try:
        text = str(date_time).replace("Z", "+00:00")
        moment = datetime.fromisoformat(text)
        if moment.tzinfo is None:
            moment = moment.replace(tzinfo=timezone.utc)
        return int(moment.timestamp() * 1000)
    except ValueError:
        return None

def game_has_started(team, schedule, *, missing=False):
    """True when the NFL game has started or finished.

    missing: value when the team has no schedule row (bye / unknown).
    Score checker uses missing=True so byes don't count as 'left to play'.
    """
    info = schedule_info(team, schedule)
    if not info:
        return missing
    if info.get("is_over") or info.get("is_in_progress") or info.get("has_started"):
        return True
    kickoff = kickoff_ms(team, schedule)
    return kickoff is not None and datetime.now().timestamp() * 1000 >= kickoff

def game_is_live(team, schedule):
    """True when the NFL game is in progress (or kickoff passed, not final)."""
    info = schedule_info(team, schedule)
    if not info or info.get("is_over"):
        return False
    if info.get("is_in_progress") or info.get("has_started"):
        return True
    return False

# --- Scoring / projections ---------------------------------------------

def format_points(points):
    if points is None:
        return ""
    return f"{points:.1f}"

def has_median(league):
    return bool((league.get("settings") or {}).get("league_average_match"))

def league_median(matchups):
    """Median of current matchup points across the league (live or final)."""
    scores = [float(row.get("points") or 0) for row in matchups or []]
    if not scores:
        return None
    return statistics.median(scores)

def projected_points(player_id, player, projections, scoring):
    row = projections.get(player_id) or {}
    if not row:
        return None
    scoring = scoring or {}

    total = 0.0
    used_stat = False
    for stat, value in row.items():
        if not isinstance(value, (int, float)):
            continue
        if stat in SKIP_PROJ_STATS or stat.startswith(
            ("pts_", "adp", "pos_adp", "pos_rank")
        ):
            continue
        weight = scoring.get(stat)
        if isinstance(weight, (int, float)):
            total += weight * value
            used_stat = True

    rec = row.get("rec")
    pos = (player or {}).get("position")
    bonus_key = POSITION_REC_BONUS.get(pos)
    if (
        bonus_key
        and isinstance(rec, (int, float))
        and isinstance(scoring.get(bonus_key), (int, float))
        and not isinstance(row.get(bonus_key), (int, float))
    ):
        total += scoring[bonus_key] * rec
        used_stat = True

    if used_stat:
        return total

    rec_weight = scoring.get("rec")
    if isinstance(rec_weight, (int, float)) and rec_weight >= 0.75:
        return row.get("pts_ppr")
    if isinstance(rec_weight, (int, float)) and rec_weight >= 0.25:
        return row.get("pts_half_ppr")
    return row.get("pts_std") or row.get("pts_ppr")

# --- Player helpers ----------------------------------------------------

def player_positions(player):
    positions = set(player.get("fantasy_positions") or [])
    if player.get("position"):
        positions.add(player["position"])
    return positions

def player_name(player, player_id):
    name = player.get("full_name")
    if name:
        return name
    combined = f"{player.get('first_name') or ''} {player.get('last_name') or ''}".strip()
    if combined:
        return combined
    if player.get("position") == "DEF" or player_id.isalpha():
        return f"{player.get('team') or player_id} DEF"
    return player_id

def player_team(player):
    return player.get("team") or player.get("team_abbr")

def is_unplayable(player):
    if not player or not player_team(player) or player.get("active") is False:
        return True
    injury = (player.get("injury_status") or "").strip().lower()
    if injury in UNPLAYABLE_INJURY:
        return True
    status = (player.get("status") or "").strip().lower()
    return status in {"inactive", "injured reserve", "non football injury"}

def is_qb(player):
    return "QB" in player_positions(player) or player.get("position") == "QB"

def played_this_week(player_id, week_stats):
    """True when week stats show the player entered the game."""
    row = (week_stats or {}).get(player_id) or {}
    for key in PLAYED_STAT_KEYS:
        value = row.get(key)
        if isinstance(value, (int, float)) and value > 0:
            return True
    return False

def starter_problem(player_id, player, teams_in_week, *, soft=False):
    """Reason a starter slot is a problem, or None if fine.

    soft=True also flags Questionable / Doubtful (lineup_checker).
    league_lineups keeps soft=False for hard failures only.
    """
    if not player_id or player_id == "0":
        return "empty"
    if not player:
        return "Unknown player"

    team = player_team(player)
    if not team:
        return "No NFL team"
    if teams_in_week and team not in teams_in_week:
        return "Bye"

    injury = (player.get("injury_status") or "").strip().lower()
    labels = dict(HARD_INJURY)
    if soft:
        labels.update(SOFT_INJURY)
    if injury in labels:
        return labels[injury]

    status = (player.get("status") or "").strip().lower()
    if status in {"inactive", "injured reserve", "non football injury"}:
        return player.get("status") or "Inactive"
    if player.get("active") is False:
        return "Inactive"
    return None

def slot_eligible(slot, player):
    positions = player_positions(player)
    if slot in FLEX_ELIGIBLE:
        return bool(positions & FLEX_ELIGIBLE[slot])
    return slot in positions

# --- Matchups / starters -----------------------------------------------

def matchup_for_roster(matchups, roster_id):
    for row in matchups or []:
        if row.get("roster_id") == roster_id:
            return row
    return None

def find_opponent(matchups, my_roster, rosters):
    """Return (opponent_roster, opponent_matchup_row). Either may be None."""
    if not my_roster:
        return None, None
    mine = matchup_for_roster(matchups, my_roster.get("roster_id"))
    if not mine or mine.get("matchup_id") is None:
        return None, None
    matchup_id = mine["matchup_id"]
    for row in matchups or []:
        if row.get("matchup_id") == matchup_id and row.get("roster_id") != mine.get("roster_id"):
            return find_roster_by_id(rosters, row.get("roster_id")), row
    return None, None

def apply_matchup_starters(roster, matchup):
    """Prefer week matchup starters over roster.starters.

    Sleeper's roster.starters can lag (empty slots) while matchup.starters
    already has the lineup set for the week.
    """
    if not roster:
        return roster
    starters = (matchup or {}).get("starters")
    if not starters:
        return roster
    updated = dict(roster)
    updated["starters"] = list(starters)
    return updated

def week_roster(roster, matchups):
    """Roster with this week's matchup starters applied."""
    if not roster:
        return None
    return apply_matchup_starters(
        roster,
        matchup_for_roster(matchups, roster.get("roster_id")),
    )

def starting_slots(league, roster, starters=None):
    positions = [
        slot
        for slot in (league.get("roster_positions") or [])
        if slot not in SKIP_SLOTS
    ]
    if starters is None:
        starters = roster.get("starters") if roster else None
    starters = list(starters or [])
    while len(starters) < len(positions):
        starters.append("0")
    return list(zip(positions, starters[: len(positions)]))

def bench_ids(roster, starter_ids):
    reserved = set(roster.get("reserve") or [])
    taxi = set(roster.get("taxi") or [])
    out = []
    for player_id in roster.get("players") or []:
        if (
            player_id in starter_ids
            or player_id in reserved
            or player_id in taxi
            or not player_id
            or player_id == "0"
        ):
            continue
        out.append(player_id)
    return out

# --- FAAB / transactions -----------------------------------------------

def is_faab_league(league):
    return (league.get("settings") or {}).get("waiver_type") == 2

def faab_budget(league):
    budget = (league.get("settings") or {}).get("waiver_budget")
    return int(budget) if isinstance(budget, (int, float)) else None

def faab_remaining(league, roster):
    """Current FAAB left for a roster, or None if not a FAAB league."""
    if not is_faab_league(league):
        return None
    budget = faab_budget(league)
    if budget is None:
        return None
    used = (roster.get("settings") or {}).get("waiver_budget_used") or 0
    if not isinstance(used, (int, float)):
        used = 0
    return int(budget - used)

def faab_budget_info(league, roster):
    """Return (budget, remaining) for FAAB leagues, else (None, None)."""
    budget = faab_budget(league)
    if budget is None:
        return None, None
    return budget, faab_remaining(league, roster)

def walk_league_history(league_id, max_seasons=3):
    """Current league plus previous seasons via previous_league_id."""
    chain = []
    current = league_id
    seen = set()
    while current and current not in seen and len(chain) < max_seasons:
        seen.add(current)
        meta = fetch_json(f"{SLEEPER}/league/{current}")
        if not meta:
            break
        chain.append(meta)
        current = meta.get("previous_league_id")
    return chain

def load_league_transactions(league_id, max_week=18):
    """All transactions for weeks 1..max_week (parallel)."""
    if not league_id:
        return []

    def load_week(week):
        try:
            return fetch_json(f"{SLEEPER}/league/{league_id}/transactions/{week}") or []
        except (OSError, TimeoutError, urllib.error.URLError):
            return []

    rows = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        for batch in executor.map(load_week, range(1, max_week + 1)):
            rows.extend(batch)
    return rows

def is_completed_add(tx):
    """Completed waiver/FA claim with at least one add (drops alone do not count)."""
    if (tx or {}).get("status") != "complete":
        return False
    if tx.get("type") not in {"waiver", "free_agent"}:
        return False
    return bool(tx.get("adds"))

def count_adds_by_owner(transactions, roster_to_owner):
    """owner_id -> count of completed add transactions this season."""
    counts = defaultdict(int)
    for tx in transactions or []:
        if not is_completed_add(tx):
            continue
        roster_ids = tx.get("roster_ids") or []
        if not roster_ids:
            continue
        owner_id = roster_to_owner.get(roster_ids[0])
        if owner_id:
            counts[owner_id] += 1
    return counts

def iter_waiver_bids(transactions, roster_to_owner):
    """Yield bid dicts for waiver claims (wins and failed attempts)."""
    for tx in transactions or []:
        if tx.get("type") != "waiver":
            continue
        settings = tx.get("settings") or {}
        bid = settings.get("waiver_bid")
        if not isinstance(bid, (int, float)):
            continue
        roster_ids = tx.get("roster_ids") or []
        if not roster_ids:
            continue
        roster_id = roster_ids[0]
        owner_id = roster_to_owner.get(roster_id)
        if not owner_id:
            continue
        adds = tx.get("adds") or {}
        yield {
            "owner_id": owner_id,
            "roster_id": roster_id,
            "bid": int(bid),
            "status": tx.get("status"),
            "won": tx.get("status") == "complete",
            "player_ids": list(adds.keys()),
            "week": tx.get("leg"),
        }

def load_faab_bid_history(league, max_seasons=3, max_week=18):
    """Aggregate waiver bids by owner across recent league seasons.

    Includes winning and failed claims (Sleeper stores both with waiver_bid).
    """
    if not is_faab_league(league):
        return {"faab": False, "seasons": [], "by_owner": {}, "league_avg": None}

    chain = walk_league_history(league["league_id"], max_seasons=max_seasons)
    by_owner = {}
    seasons = []

    def ensure(owner_id):
        if owner_id not in by_owner:
            by_owner[owner_id] = {
                "bids": [],
                "wins": 0,
                "fails": 0,
                "spent": 0,
            }
        return by_owner[owner_id]

    for meta in chain:
        league_id = meta["league_id"]
        seasons.append(str(meta.get("season") or "?"))
        try:
            with ThreadPoolExecutor(max_workers=3) as executor:
                rosters_f = executor.submit(
                    fetch_json, f"{SLEEPER}/league/{league_id}/rosters"
                )
                tx_f = executor.submit(
                    load_league_transactions, league_id, max_week
                )
                rosters = rosters_f.result() or []
                transactions = tx_f.result() or []
        except (OSError, TimeoutError, urllib.error.URLError):
            continue

        owners = roster_owner_map(rosters)
        for bid in iter_waiver_bids(transactions, owners):
            profile = ensure(bid["owner_id"])
            profile["bids"].append(bid["bid"])
            if bid["won"]:
                profile["wins"] += 1
                profile["spent"] += bid["bid"]
            else:
                profile["fails"] += 1

    all_bids = []
    summaries = {}
    for owner_id, profile in by_owner.items():
        bids = profile["bids"]
        if not bids:
            continue
        all_bids.extend(bids)
        ordered = sorted(bids)
        mid = len(ordered) // 2
        median = (
            ordered[mid]
            if len(ordered) % 2
            else (ordered[mid - 1] + ordered[mid]) / 2
        )
        summaries[owner_id] = {
            "count": len(bids),
            "wins": profile["wins"],
            "fails": profile["fails"],
            "spent": profile["spent"],
            "avg": sum(bids) / len(bids),
            "median": float(median),
            "max": max(bids),
        }

    league_avg = (sum(all_bids) / len(all_bids)) if all_bids else None
    return {
        "faab": True,
        "seasons": seasons,
        "budget": faab_budget(league),
        "by_owner": summaries,
        "league_avg": league_avg,
        "bid_count": len(all_bids),
    }

def faab_tendency_label(profile, league_avg):
    """Style key from bid history (relative to league average bid)."""
    if not profile or profile.get("count", 0) <= 0:
        return None
    avg = profile["avg"]
    count = profile["count"]
    max_bid = profile.get("max", 0) or 0
    baseline = league_avg if league_avg and league_avg > 0 else 8.0

    if count < 4:
        return "quiet"
    # Whale = pays up consistently, not one spike.
    if avg >= baseline * 1.55:
        return "whale"
    if avg >= baseline * 1.25 and max_bid >= max(40, baseline * 5):
        return "whale"
    if avg <= max(baseline * 0.5, 2.0):
        return "frugal"
    if count >= 18 and avg <= baseline * 1.2:
        return "busy"
    return "steady"

def faab_tendency_phrase(profile, league_avg):
    """Dry FAAB habit line — blunt, not cutesy."""
    if not profile or profile.get("count", 0) <= 0:
        return "no bids on record"
    style = faab_tendency_label(profile, league_avg) or "steady"
    avg = profile["avg"]
    count = profile["count"]
    max_bid = profile.get("max", 0) or 0
    wins = profile.get("wins", 0)
    avg_text = f"${avg:.0f}" if avg >= 10 else f"${avg:.1f}"
    max_text = f"${max_bid:.0f}"

    if style == "quiet":
        return f"barely claims · {count} bids · max {max_text}"
    if style == "whale":
        return f"overpays · avg {avg_text} · max {max_text}"
    if style == "frugal":
        return f"Jewish · avg {avg_text} · {count} bids"
    if style == "busy":
        return f"always on waivers · avg {avg_text} · {count} bids"
    win_rate = int(round(100 * wins / count)) if count else 0
    return f"average spender · avg {avg_text} · {win_rate}% win"

def faab_market_factor(history, my_user_id=None):
    """Bid multiplier from leaguemate history (~0.85–1.25); 1.0 when thin."""
    if not history or not history.get("faab"):
        return 1.0
    if (history.get("bid_count") or 0) < 8:
        return 1.0

    budget = float(history.get("budget") or 100)
    expected = max(3.0, budget * 0.08)
    league_avg = history.get("league_avg")
    baseline = league_avg if league_avg and league_avg > 0 else expected

    rivals = []
    for owner_id, profile in (history.get("by_owner") or {}).items():
        if my_user_id and owner_id == my_user_id:
            continue
        if (profile.get("count") or 0) >= 3:
            rivals.append(profile)

    factor = 1.0
    if league_avg:
        if league_avg >= expected * 1.35:
            factor += 0.12
        elif league_avg >= expected * 1.15:
            factor += 0.06
        elif league_avg <= expected * 0.6:
            factor -= 0.08
        elif league_avg <= expected * 0.75:
            factor -= 0.04

    if rivals:
        top_avg = max(float(profile.get("avg") or 0) for profile in rivals)
        top_max = max(float(profile.get("max") or 0) for profile in rivals)
        if top_avg >= baseline * 1.4:
            factor += 0.08
        elif top_avg >= baseline * 1.2:
            factor += 0.04
        if top_max >= max(40.0, budget * 0.35):
            factor += 0.03

    return max(0.85, min(1.25, factor))

def suggest_faab_bid(entry, remaining, budget, rank_index, market_factor=1.0):
    """Frugal clear bid from ownership/need/score, nudged by market_factor.

    entry keys used: need, score, owned, proj, trend24, trend72.
    """
    if remaining is None or remaining <= 0:
        return None

    need = float(entry.get("need") or 0.0)
    score = float(entry.get("score") or 0.0)
    owned = entry.get("owned")
    proj = entry.get("proj")
    budget = float(budget or remaining)
    market_factor = max(0.85, min(1.25, float(market_factor or 1.0)))

    # ~18–28¢ per rostered % — clears fluff, avoids dumping FAAB.
    rate = 0.18 + 0.06 * min(need, 1.0)
    if rank_index == 0:
        rate += 0.04
    elif rank_index == 1:
        rate += 0.02
    t24 = entry.get("trend24") or 0
    t72 = entry.get("trend72") or 0
    if t72 and t24 and t72 >= max(t24 * 2, t24 + 50):
        rate += 0.02
    rate = min(rate, 0.28)

    if (
        isinstance(owned, (int, float))
        and owned > 0
        and isinstance(proj, (int, float))
        and proj >= 3
    ):
        bid_100 = owned * rate
    else:
        # Dynasty / no OWN: small absolute bids from score + proj.
        bid_100 = 1.5 + 3.0 * min(score, 1.2) + 2.0 * need
        if isinstance(proj, (int, float)):
            bid_100 += min(max(proj, 0), 15) * 0.15
        if rank_index == 0:
            bid_100 += 1.5
        elif rank_index == 1:
            bid_100 += 0.75

    if budget <= 100:
        scale = budget / 100.0
    elif budget <= 200:
        scale = (budget / 100.0) ** 0.5
    else:
        scale = 1.0

    bid = int(round(bid_100 * scale * market_factor))
    if rank_index == 0:
        cap_pct = 0.18 if market_factor >= 1.12 else 0.15
    else:
        cap_pct = 0.12
    bid = min(bid, max(1, int(remaining * cap_pct)))
    bid = max(1, min(bid, remaining))
    if bid >= remaining and remaining > 1 and rank_index > 0:
        bid = remaining - 1
    return bid

def load_faab_histories(leagues, max_workers=6):
    """league_id -> FAAB bid history (FAAB leagues only)."""
    faab_leagues = [league for league in leagues or [] if is_faab_league(league)]
    if not faab_leagues:
        return {}

    def fetch_one(league):
        try:
            return league["league_id"], load_faab_bid_history(league, 3, 18)
        except (OSError, TimeoutError, urllib.error.URLError):
            return league["league_id"], None

    histories = {}
    workers = min(max_workers, len(faab_leagues))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        for league_id, history in executor.map(fetch_one, faab_leagues):
            if history:
                histories[league_id] = history
    return histories

