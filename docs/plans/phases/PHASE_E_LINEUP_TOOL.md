# Phase E: Lineup tool (Pro)

**Repo:** `fredkamm/fantasy-stat-nerds`, branch `accounts-pro` (never `main`, which is the deployed site)
**Prepared by:** FSN Head Dev, 2026-09-30 (replaces the 2026-09-15 draft)
**Depends on:** Phases A to D on `accounts-pro`, head `85dd50e` or later (Phase D passed audit with CI green on `85dd50e`; `ceeee6e` on top is docs only)
**Specs:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`, `PHASE_D_STRIPE_PRO.md` (the `withPro` gate, `ProGate` and paywall this phase builds on)
**Design:** `active/pro/PHASE_E_SCREENS_HANDOFF.md` and the 6 mocks in `active/pro/phase-e/` (direction approved by Fred 2026-09-30). This replaces `PREMIUM_LINEUP_HANDOFF.md` and the `fsn-premium-lineup-*` mocks; do not build from those. The paywall stays the Phase D one (`phase-d/1-lineup-paywall`), already built as `ProPaywall`.
**Logic source:** `premium-scripts/lineup_checker.py` and `sleeper.py` (Fred attaches both to run E1). Usage math comes from `waiver_checker.py` (`week_usage`, `USAGE_LOOKBACK`).

Two Cursor runs, like Phase D. Each run: do the steps in order, commit per step, run `lint`, `format:check`, `typecheck`, `test` and `build` **once at the end**, then push to `accounts-pro`. Do not write new tests. Existing tests must keep passing (update a typed fixture only if the typechecker requires it).

**Section 10 lists open questions. The items marked "blocks E1" must be answered in this file before run E1 starts.** The Designer's answers of 2026-09-30 are folded into the handoff and into this plan.

---

## 1. End goal

A Pro user with a linked Sleeper account opens `/tools/lineup` and sees, one league at a time, what to fix before kickoff in every non-best-ball league they're in this NFL week: empty slots, byes, injured starters and clear bench upgrades, each with the bench players who can swap in. Close calls (FLEX timing swaps and "Consider starting" ideas) are shown separately and never count as problems. A picker triages all leagues into Needs attention, Close calls and All set. If projections are down, the checks that don't need them still run. The tool is read-only; it never changes a lineup on Sleeper.

---

## 2. What already exists (don't rebuild it)

- **API gate.** `worker/auth/access.ts` has `requireSession`, `withSession`, `requirePro` (403 `pro_required`) and `withPro` (runs `requirePro`, then the handler, then sets `Cache-Control: private, no-store` and the session cookie). `withPro`'s handler takes no arguments today, so it can't see the Sleeper link; run E1 step 7 fixes that.
- **Stub route.** `worker/index.ts` answers `GET /api/tools/lineup` with `withPro(request, env, () => json({ status: "coming_soon" }))` after `routeAccountApi` and `routeBillingApi`. Phase E replaces the handler, not the gate.
- **Front-end gate.** `src/components/account/ProGate.tsx` (loading, then sign-in, then link Sleeper, then `ProPaywall`, then `<Outlet />`) and `src/components/account/ProPaywall.tsx`. `src/app/router.tsx` already has `<Route element={<ProGate />}><Route path="tools/lineup" element={<LineupPlaceholderPage />} /></Route>`, and `tools` redirects to `/tools/lineup`. The drawer's Tools label and Lineup row already open it.
- **Placeholder.** `src/pages/tools/LineupPlaceholderPage.tsx` ("The checker is not wired up yet."). Phase E deletes it.
- **Sleeper access.** `worker/sleeper/client.ts` (`SleeperClient`: `getUser`, `getUserLeagues`, `getLeagueRosters`, `getNflState`, `getNflPlayers`, `mapWithConcurrency`), `worker/sleeper/http.ts` (retries plus the `caches.default` origin cache; TTL comes from `cacheTtlSeconds` or `sleeperTtlFromPath`), `worker/sleeper/cachePolicy.ts` (`SLEEPER_CACHE_TTL_SECONDS`), `worker/sleeper/playerCatalog.ts` (`getCachedPlayerCatalog`, 1-hour in-isolate cache over `normalizePlayerCatalog`), schemas in `worker/sleeper/schemas/` (`league.ts` has `settings`, `scoring_settings`, `roster_positions`, `display_order`; rosters have `players`, `starters`, `reserve`, `taxi`, `co_owners`).
- **Gaps the port has to close:** there is no client method for projections, NFL scores (the schedule) or weekly stats; `sleeperPlayerSchema` and the `Player` domain type (`shared/domain/player.ts`, built in `worker/normalize/player.ts`) drop `injury_status`; `/players/nfl` is origin-cached for 7 days (`playerCatalog: 604_800`), too stale for injuries.
- **League order.** `mergeLeagueCards` in `worker/discovery/service.ts` sorts by Sleeper `display_order`, then name. That is the "user's league order" the picker uses.
- **Flex slots.** `shared/sleeper/display.ts` `depthChartColumns` hard-codes FLEX, REC_FLEX and SUPER_FLEX and misses WRRB_FLEX. There is no shared slot-eligibility map yet.
- **UI kit.** `LoadingState`, `ErrorState` (with `onRetry`), `Badge` (tones `neutral`, `accent`, `warning`, `danger`, ...), `Select` (grouped listbox with keyboard and outside-click handling), `MainContainer`, `useDocumentTitle` plus `formatPageTitle`, and `parseApiJson` in `src/lib/api/`. There is no outline `Button` variant; "Open in Sleeper" is a link styled like the `Link` in `ProGate`.

---

## 3. Decisions for this phase

- **Backend scope, as agreed by FSN Scripts and Fred's group:** (1) port `lineup_checker.py` to TypeScript, with the Scripts fixes ("0.1-pt threshold, REC_FLEX/WRRB_FLEX + started games"); (2) usage signals and defense-vs-position signals; (3) a daily cached player list, plus cached schedule and projections; (4) the existing `withPro` gate on the API and the existing `ProGate`/paywall on the front end. Nothing beyond this.
- **One request checks every league.** `GET /api/tools/lineup` evaluates every non-best-ball league on load so the picker can triage. The client never asks per league.
- **The server owns every rule.** The response carries finished results (status, problems, swaps with gains, timing rows, ideas). The client only lays them out and formats times.
- **Times go to the client as epoch ms.** The Worker runs in UTC, so kickoffs and `checkedAt` are formatted in the browser's local time.
- **One threshold constant.** `UPGRADE_THRESHOLD_POINTS = 1` drives both the Upgrade flag (gap **more than** it) and the "Consider starting" window (gap **within** it either way). Its value is Fred's call (section 10). Nothing else hard-codes 1.
- **Scripts fix 1: 0.1-pt threshold** (confirmed from team memory). Every projection comparison uses values rounded to 0.1, the precision the UI shows, so a difference only counts at 0.1 or more. The CLI compares raw floats, so 9.44 against 9.36 counts as "higher" while both display as 9.4. With rounding, a shown gain is never "+0.0", "Even" means the rounded values are equal, and a gap that displays as 1.0 is not an Upgrade.
- **Scripts fix 2: REC_FLEX/WRRB_FLEX** (confirmed). One eligibility map covers FLEX (RB/WR/TE), REC_FLEX (WR/TE), WRRB_FLEX (WR/RB), SUPER_FLEX (QB/RB/WR/TE) and IDP_FLEX (the CLI list), shared by lineup rules, timing swaps and `depthChartColumns` (which gains WRRB_FLEX).
- **Scripts fix 3: started games** (confirmed). A player whose NFL game has started is skipped everywhere: no problem row, no Upgrade, never a swap, never part of a timing row, never in an idea (section 4, rule 2).
- **No per-user response cache.** Only upstream Sleeper data is cached (section 5). The response is `private, no-store` through `withPro`, so one user's results can never be served to another.

---

## 4. Rules (port of `check_league`, plus the new handoff rules)

Terms: a player is **locked** when their NFL game has started or finished (`is_in_progress`, `is_over` or `has_started`, else kickoff time has passed; port `team_locked`). A player is on **bye** when their team has no game in this week's schedule. The **bench pool** for a slot is the roster's `players` minus starters, `reserve` and `taxi` (port `bench_ids`), filtered to slot-eligible, unlocked players whose own reason is none, Questionable or Doubtful (the CLI's `BENCH_OK_REASONS`), sorted by projection (highest first, missing last), then name.

1. **Leagues.** If NFL state has no current week (off-season), stop and return `week: null` with no leagues. Otherwise NFL state gives `season` (`league_season ?? season`) and `week` (`display_week ?? week`), as the CLI does. Load the user's leagues for that season, drop best ball (`settings.best_ball` truthy), and sort in the user's league order (section 2). Find the user's roster by `owner_id` or `co_owners`; a league where none is found gets status `no_roster` and no rules run for it.
2. **Skip started games.** Locked players are removed before any other rule runs: a locked starter gets no problem, Upgrade, timing row or idea, and a locked bench player is never a swap or an idea ("Players already playing are skipped."). Lock is checked at request time against the live schedule.
3. **Problems.** For each unlocked starting slot (`roster_positions` without BN, IR, TAXI, zipped with `starters`, padded with empties), the reason is, in the CLI's order: empty, unknown player, no NFL team, Bye, then injury status (Out, IR, PUP, Suspended, Inactive, COVID, DNR, Doubtful, Questionable), then inactive player status. A starter with a reason is a problem, with up to 5 swaps from the bench pool (the CLI's `MAX_BENCH`).
4. **Upgrade.** A starter with no reason becomes an Upgrade problem when at least one bench-pool player's rounded projection beats the starter's by more than `UPGRADE_THRESHOLD_POINTS`. Its swaps are only those bench players (up to 5). Needs projections.
5. **Swap gain.** A swap row carries `gain` (bench minus starter, rounded to 0.1) when it is positive and the starter still has a projection to beat (Q, D or Upgrade). For every other reason (Out, IR, Bye, Empty and the rest) `gain` is null and the row shows plain "proj". Confirmed by the Designer (handoff item 3).
6. **Timing (close call).** For each flex slot (FLEX, REC_FLEX, WRRB_FLEX, SUPER_FLEX) whose starter has no reason, find a regular starter with no reason where the flex starter is eligible for the regular slot, the regular starter is eligible for the flex slot, the flex starter kicks off strictly earlier, and neither game has started. If several qualify, pair with the latest kickoff. One timing row per flex slot, and a regular starter is used at most once. Works without projections.
7. **Consider starting (close call).** Pairs of an unlocked starter with no reason (and no Upgrade) and a bench-pool player eligible for that slot, where the rounded gap is within `UPGRADE_THRESHOLD_POINTS` either way **and** at least one signal holds for the bench player: `usage_up` or `soft_matchup` (section 6). At most 2 per league, highest gap first; each starter and each bench player appears in one idea at most. Needs projections. Ideas also show in flagged leagues when they exist.
8. **League status.** Any problem: `needs_attention` (picker badge = number of problems). Otherwise any timing row or idea: `close_call` (picker shows "1 idea" / "N ideas", counting timing rows plus ideas; mock 3 counts a timing row as "1 idea"). Otherwise `all_set`. A league with no roster for the user is `no_roster` (rule 1). The summary "X of Y leagues need attention" counts `needs_attention` leagues over Y, the checked leagues, which excludes `no_roster`.
9. **No projections.** When the projections fetch fails or has no rows for the week, set `projectionsAvailable: false`, send every projection as null, and skip rules 4, 5 and 7. Rules 3 and 6 still run.

---

## 5. Data and caching

New `SleeperClient` methods, each a thin `getJson` wrapper like the existing ones, with Zod schemas in a new `worker/sleeper/schemas/week.ts` (only the fields used, `.passthrough()` like the others):

| Method | Path | Used for | Origin-cache TTL |
|---|---|---|---|
| `getWeekScores(season, week)` | `/scores/nfl/regular/{season}/{week}` | schedule: opponent, home/away, `start_time`, `date_time`, `is_in_progress`, `is_over`, `has_started`, `canceled` | existing `live` (60 s) |
| `getWeekProjections(season, week)` | `/projections/nfl/regular/{season}/{week}` | projections (map of player id to stat line) | new `projections: 21_600` (6 h, the CLI's `PROJECTIONS_TTL`) |
| `getWeekStats(season, week)` | `/stats/nfl/regular/{season}/{week}` | usage and defense-vs-position (completed weeks only) | new `weekStats: 43_200` (12 h, the CLI's `SEASON_STATS_TTL`) |

- **Daily player list.** Change `SLEEPER_CACHE_TTL_SECONDS.playerCatalog` from `604_800` to `86_400`, so `/players/nfl` (and its injury statuses) is at most a day old everywhere. Keep using `getCachedPlayerCatalog`. Add `injury_status: nullableString` to `sleeperPlayerSchema` and `injuryStatus: string | null` to `Player`, set in `normalizePlayer`.
- Add the two new keys to `SLEEPER_CACHE_TTL_SECONDS` and map the new paths in `sleeperTtlFromPath` so callers don't pass TTLs by hand.
- Rosters use the existing `live` TTL, so a swap made in Sleeper shows up here within about a minute.
- Fetch rosters for all leagues with `client.mapWithConcurrency`, and the player list, scores, projections and stats in parallel.
- A Sleeper failure other than projections returns the existing `sleeperErrorResponse`. A stats failure means no signals, so no ideas; the rest of the result is unaffected.

---

## 6. Signals

- **Usage** (port `week_usage` from `waiver_checker.py`): QB `pass_att`; RB `rush_att + 0.5 × rec_tgt`; WR and TE `rec_tgt`; other positions have none. Computed from completed weeks before the current week.
- **`usage_up`:** the rule that turns usage into "Usage up" (lookback, what it's compared against, and the minimum change) is open (section 10, blocks E1). Put its numbers in named constants next to `UPGRADE_THRESHOLD_POINTS`.
- **Defense vs position:** for each NFL defense, the fantasy points it allowed to each position in completed weeks, using each player's team from the player list and that week's opponent from that week's scores. Score with the league's own scoring (the same `projectedPoints` port applied to the stat line).
- **`soft_matchup`:** the window, and what counts as "soft" (rank cut-off or points above average), are open (section 10, blocks E1). Named constants again.

---

## 7. API

`GET /api/tools/lineup`, gated by `withPro`. 403 `sleeper_link_required` (same body as `handleMyLeagues`) if the Pro user has no Sleeper link. Types live in a new `shared/api/lineup.ts`:

```ts
export type LineupReason =
  | "empty" | "bye" | "out" | "ir" | "doubtful" | "questionable" | "upgrade"
  | "pup" | "suspended" | "inactive" | "covid" | "dnr" | "unknown_player" | "no_team";
// "inactive" also covers the CLI's status-based cases (Inactive, Injured Reserve, Non Football Injury).

export type LineupGame = { opponent: string; home: boolean; kickoff: number | null };

export type LineupPlayer = {
  playerId: string;
  name: string;
  position: string | null;
  game: LineupGame | null; // null on bye
  projection: number | null; // rounded to 0.1; null when unknown or projections are down
};

export type LineupProblem = {
  slot: string;
  reason: LineupReason;
  starter: LineupPlayer | null; // null for an empty slot
  swaps: Array<LineupPlayer & { gain: number | null }>; // max 5, already sorted
};

export type LineupTiming = {
  flexSlot: string;
  flex: LineupPlayer;
  regularSlot: string;
  regular: LineupPlayer;
};

export type LineupIdea = {
  slot: string;
  bench: LineupPlayer;
  starter: LineupPlayer;
  gap: number; // bench minus starter, rounded to 0.1
  signals: Array<"usage_up" | "soft_matchup">;
};

export type LineupLeague = {
  leagueId: string;
  name: string;
  status: "needs_attention" | "close_call" | "all_set" | "no_roster";
  problems: LineupProblem[];
  timing: LineupTiming[];
  ideas: LineupIdea[];
};

export type LineupResponse = {
  week: number | null; // null when there is no current NFL week; leagues is then empty
  checkedAt: number;
  projectionsAvailable: boolean;
  leagues: LineupLeague[]; // non-best-ball only, in the user's league order; no_roster leagues have empty arrays
};
```

---

## 8. Run E1: Lineup backend (8 steps)

1. **Shared slots.** Add `shared/sleeper/slots.ts` with `SKIP_SLOTS`, `FLEX_ELIGIBLE` (section 3), `TIMING_FLEX_SLOTS` (FLEX, REC_FLEX, WRRB_FLEX, SUPER_FLEX) and `slotEligible(slot, positions)`. Make `depthChartColumns` in `shared/sleeper/display.ts` read `FLEX_ELIGIBLE` and its `SKIP_SLOTS` instead of its own copies.
2. **Player injury status and daily TTL.** As in section 5 (schema, `Player`, `normalizePlayer`, `playerCatalog: 86_400`).
3. **Week data.** `worker/sleeper/schemas/week.ts`, the three client methods, the two TTL keys and their `sleeperTtlFromPath` entries (section 5).
4. **League order helper.** Pull the comparator out of `mergeLeagueCards` into one exported function in `worker/discovery/service.ts` (display order, then name) and use it in both places.
5. **Engine,** in a new `worker/lineup/` folder (next to `worker/league/`, `worker/history/`):
   - `schedule.ts`: build the team schedule map from scores (skip canceled games), `isLocked`, and kickoff as epoch ms (port `team_schedule` and `team_locked`).
   - `projection.ts`: port `projected_points` (league scoring weights over the stat line, the TE/WR/RB reception bonus, then the `pts_ppr` / `pts_half_ppr` / `pts_std` fallback), plus `roundPoints` to 0.1.
   - `signals.ts`: usage and defense vs position (section 6) and their constants.
   - `rules.ts`: `UPGRADE_THRESHOLD_POINTS` and the rules in section 4, as pure functions over already-loaded data.
   - `assemble.ts`: load inputs (section 5), run the rules for each league, return `LineupResponse`.
   Keep files focused; no file holds the whole engine.
6. **Handler.** `handleLineup(env, session)` in a new `worker/routes/lineup.ts`: the Sleeper-link check, then `assemble`, then `json(result)`; errors go through `sleeperErrorResponse`.
7. **Gate and route.** Change `withPro`'s handler type to `(session: SessionUser) => Promise<Response>` and pass the session in (the stub is its only caller today). In `worker/index.ts`, replace the stub with `withPro(request, env, (session) => handleLineup(env, session))`. If nothing outside `access.ts` imports `requirePro` any more, drop its export and its `@public` comment so knip stays clean.
8. **Docs.** One line in `docs/CURRENT_STATUS.md`: "Phase E adds Lineup (Pro): empty slots, byes, injuries, bench upgrades, FLEX timing and close-call ideas across the linked user's leagues, read-only." Add the three Sleeper endpoints to `docs/api/SLEEPER_API_PLAN.md` in its existing format.

Then run the checks once and push.

**Done when:** signed in as Fred (Pro, linked), `GET /api/tools/lineup` returns every non-best-ball league in Sleeper order. Empty, bye and injury problems and their swap lists match `python lineup_checker.py` for the same moment (Upgrades differ on purpose: the CLI flags any higher bench player, this flags more than `UPGRADE_THRESHOLD_POINTS`). Locked starters are absent. A league with a FLEX starter kicking off earlier than an eligible regular starter shows a timing row and `close_call`. With the projections call forced to fail locally, `projectionsAvailable` is false, every projection is null, and there are no Upgrades or ideas. A free user gets 403 `pro_required`, signed out gets 401.

---

## 9. Run E2: Lineup screens (5 steps)

Build from `active/pro/PHASE_E_SCREENS_HANDOFF.md` and the mocks in `active/pro/phase-e/` (Fred attaches both). Its 8 required items are part of this spec, and copy must match the mocks word for word (no em dashes, nothing added). Mocks are 375 wide; the page is mobile-first and uses the same AppShell navigation at every width. Do not build from `PREMIUM_LINEUP_HANDOFF.md` or `fsn-premium-lineup-*`. Reuse existing components and tokens (teal is `--accent`, amber `--warning`, red `--danger`).

1. **Client helper.** `fetchLineup()` in a new `src/lib/api/lineup.ts` using `parseApiJson` with a type guard, like `src/lib/api/account.ts`. Add one time formatter (for example `src/lib/format/kickoff.ts`) with `Intl.DateTimeFormat` for "Sun 1:00 PM", used for kickoffs and "Checked ...".
2. **Page and route.** New `src/pages/tools/LineupPage.tsx` inside `MainContainer` (same width as the placeholder), title via `useDocumentTitle(formatPageTitle("Lineup"))`. Loading uses `LoadingState`, errors use `ErrorState` with retry (the handoff reuses the site's patterns for both). In `router.tsx` point `tools/lineup` (still inside `ProGate`) at `LineupPage`, and delete `LineupPlaceholderPage.tsx`.
3. **Header and picker** (handoff items 1, 2, 6, 8; mocks 1, 4, 5, 6). "Week N" label, the summary heading or "Lineups look set" with the teal check tile, the muted line, the amber no-projections note when `projectionsAvailable` is false, then the picker. Muted line: when X is above 0, "Checked {day time}. Players already playing are skipped." When X is 0, "{Y} leagues checked {day time}." followed by "{C} leagues have close calls." (C of 2 or more), "1 league has a close call." or "Nothing to change this week." (C is the number of `close_call` leagues). The closed picker is a full-width 48px row: league name, status on the right (amber problem-count badge / "N idea(s)" plus teal dot / teal check) and a chevron. Open: groups "Needs attention · N", "Close calls · N", "All set · N" and, last, "Couldn't check · N" (muted rows with no icon), each in league order and each shown only when it has leagues; selected league highlighted; the first 6 All set rows, then "Show N more". Build it on `Select` rather than a second listbox: add an optional `trailing` node per option and an optional footer slot for "Show N more"; everything else in `Select` stays as it is. The page opens on the first `needs_attention` league, else the first `close_call`, else the first league. No Next or Previous buttons.
   **Empty states** (handoff item 8): both use the all-clear layout with a grey tile and no picker. `week` null: "No games this week" over "Lineup checks start again when the NFL season does." Otherwise no leagues: "No leagues to check" over "Lineup checks your Sleeper leagues that aren't best ball."
4. **League card** (items 3, 7; mocks 1, 2, 5). One surface card per league, no nested panels. Problem rows: slot chip (FLEX, W/T for REC_FLEX, W/R for WRRB_FLEX, SF for SUPER_FLEX, other slots as named), name, reason badge (Out, IR, PUP, Susp, Inactive and DNR `danger`; D and Q `warning`; Bye, Empty, Unknown and No team `neutral`; Upgrade `accent`), "opp · kickoff" ("vs MIA", "@ HOU"; a bye row reads "Bye week"), projection on the right. Under each, the indented "Swap in" list with a left rule: top 3, "Show N more" up to 5, then "Show fewer"; a swap with `gain` shows the teal "+x.x" instead of "proj". A `no_roster` league's card shows only "We couldn't find your roster in this league." and Open in Sleeper. Every card ends with the "Open in Sleeper" outline link to `https://sleeper.com/leagues/{leagueId}` (new tab).
5. **Timing and Consider starting** (items 4, 5; mocks 3, 4). "Timing" section with no warning styling: "Keep your late player in {FLEX | W/T | W/R | Super Flex} for more options." (named for the flex slot), the two stacked rows (slot, name, "pos · opp", kickoff on the right) joined by "Swap with", the later kickoff in teal. "Consider starting" section: slot, bench player and position, "over {starter}", grey chips "Usage up" / "Soft matchup", gap on the right (teal "+0.7", grey "−0.4", grey "Even" when 0). In no-projections state all projection numbers, gains and ideas are hidden (the server already sends none).
Then run the checks once and push.

**Done when:** at 375px and desktop, a Pro linked user lands on the first league that needs attention, the picker groups and counts match the API, swap lists expand to 5 and collapse, the timing and Consider starting sections render as mocked, the all-clear state shows the check tile and the right close-call line, a `no_roster` league sits under "Couldn't check" and isn't counted in Y, both empty states show the grey tile without a picker, and the no-projections note hides every number while byes, injuries and timing still show. Free, unlinked and signed-out users still get the Phase D gate steps. Drawer and routes are unchanged apart from the page swap.

---

## 10. Open questions

For Fred:
1. **Upgrade threshold.** `UPGRADE_THRESHOLD_POINTS` is 1 (Upgrade when a bench player projects more than 1 point above a starter; ideas within 1 point). Keep 1, or pick another value? Blocks E1 only if it changes.
2. **"Usage up" definition** (FSN Scripts): lookback weeks, the baseline it's compared against, and the minimum change. Blocks E1.
3. **"Soft matchup" definition** (FSN Scripts): the weeks used for defense vs position and the cut-off (rank or points above average). Blocks E1.

For the Designer (blocks only this badge in E2):
4. **COVID badge.** The CLI still flags Sleeper's COVID status; the handoff gives tones for PUP, Susp, Inactive and DNR but not COVID. Red like Out, or fold it into Inactive?

Resolved 2026-09-30: the Scripts fixes (section 3), and the Designer's answers on the all-clear line, swap gain, undrawn reasons, no-roster leagues, flex labels and empty states (section 9).

---

## 11. Out of scope

Changing lineups on Sleeper, notifications, Injuries / Scores / Gameday / Waivers, new entry points (My leagues and the drawer stay as they are), a Tools overview page, per-user result caching, storing Sleeper data in D1, any change to the Phase D gates, paywall or billing.

## 12. Handoff to Phase F

Lineup is live behind Pro on `accounts-pro`. Phase F runs the full funnel on staging (email, link Sleeper, pay, Lineup) and the production checklist.
