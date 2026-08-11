# Playoff Implications Methodology

## Scope

Current-season **playoff qualification** implications only. This is not a live scoreboard, odds engine, or exact-seed simulator for unfinished weeks.

## Preconditions (supported mode)

All of the following must hold:

1. Requested season is the **current NFL season** (`league.season` matches NFL `league_season` / `season`).
2. `settings.playoff_teams` is present and ≥ 2.
3. `settings.playoff_week_start` is present.
4. NFL week is still **before** `playoff_week_start` (regular season not finished for playoff purposes).
5. League is treated as a **single table** — `settings.divisions` must be absent or 0.
6. `settings.league_average_match` must not be 1 (median / league-average matchup weeks are not modeled).

If any precondition fails, the API returns `support: "unsupported"` with a reason and no invented statuses.

## Inputs

| Input | Source |
|---|---|
| Current records | Countable regular-season matchups already loaded for the season |
| Playoff slots | `settings.playoff_teams` |
| Remaining schedule | Incomplete current-week pairings + Sleeper matchups for weeks `(nflWeek+1)…(playoff_week_start-1)` |
| Completed week | Max week among countable regular matchups |
| Tiebreak disclosure | Sleeper default: points for, then higher points against |

## Statuses (mutually exclusive priority)

| Status | Definition used here |
|---|---|
| **Clinched** | In every remaining win/loss scenario, the team is inside the playoff cut even under **adverse** ordering among identical records |
| **Eliminated** | In every scenario, the team is outside the cut even under **favorable** ordering among identical records |
| **Controls own path** | Not clinched; if the team wins all of its remaining games, it makes the playoffs in every outcome of games it is not in (adverse tie ordering) |
| **Requires help** | Alive, but winning out does not guarantee qualification |
| **Still alive** | Used when schedule is unknown / enumeration capped, or when a more specific path status is not claimed |

Statuses are omitted (or downgraded) when they cannot be defended mathematically.

## Enumeration

- Remaining games are treated as **home win or away win** only (ties not enumerated; disclosed in warnings).
- Full enumeration runs when remaining game count ≤ 16 (`2^n` scenarios).
- Above the cap: conservative independent win floors/ceilings only (avoids false clinches; may miss true clinches). Path-dependent statuses are not claimed.

## Tiebreaks and seeds

- **Clinch / elimination do not project remaining fantasy points.** Record (W-L-T) is the only clinch basis while games remain.
- Sleeper’s default standings tiebreak (PF, then higher PA) is **disclosed**, not used to invent clinch certainty.
- When teams share a record at the playoff cutoff, seed bands are marked **tiebreak-dependent** (`*`).
- Exact seed claims that require unknown commissioner overrides are never made.

## UI placement

Shown on the **current-season** season page as “Playoff race” (not a separate nav item). Unsupported formats show an empty state with the reason.

## API

`GET /api/leagues/:leagueId/seasons/:season/playoff-implications`

`:season` may be `current`, a season label, or a league season id. Non-current seasons return unsupported.
