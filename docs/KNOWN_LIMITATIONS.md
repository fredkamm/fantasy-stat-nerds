# Known Limitations

Be explicit with users and operators. None of these are silent zeros pretending to be facts.

## Product surface

- **No user accounts.** Anyone with a Sleeper username can look up public league stats.
- **No Sleeper history database.** History is fetched from Sleeper at request time (plus short-lived caches). D1 stores accounts only.
- **No full player directory or per-player ownership pages.** Those routes show an empty state. Use manager “most rostered” (top 3).
- **No per-draft pick boards** as a standalone product (removed on purpose). Drafts hub + pick lineage remain.
- **League settings history** as a dedicated feature was removed.
- **Awards and power rankings** are not in the MVP (optional Phase 19).

## Analytics honesty

- Finish ranks **beyond champion / runner-up** are not invented.
- Playoff implications run **only for the current season**, require `playoff_teams` + `playoff_week_start`, and **skip divisions and league-average (median) match**.
- Remaining-game **ties** are not fully enumerated; large remaining schedules cap scenario search.
- Unfinished **PF/PA is not projected** into clinch math.
- **Partial history** is labeled (warnings / partial badge) when a chain walk or endpoint fails.
- Caches can be **up to 90s stale** on assembled pages; completed Sleeper seasons may be cached **24h**.

## Runtime / Cloudflare

- **Workers Paid** is required for multi-season assemblies.
- Cold overview of a long dynasty is slow (many Sleeper calls). Warm cache is much faster.
- Rate limits are **per Cloudflare location**, not a global exact counter (60 API/min/IP; 20 heavy/min/IP+league).
- Origin cache and Workers Caching **expire**; empty cache still works, just slower.

## Not affiliated

Fantasy Stat Nerds is not affiliated with Sleeper. Numbers come from Sleeper’s public API and this app’s documented formulas.
