# Release Checklist

Statuses: **Complete** · **Complete with limitation** · **Deferred intentionally** · **Blocked**

Audit date: 2026-08-16. Automated tests + code review + owner production smoke (username search and league pages after Workers Paid). Live Sleeper number-for-number checks on a specific public league remain an owner spot-check.

## Core product

| Feature | Status | Notes |
|---|---|---|
| Home / username search | Complete | E2E + component tests |
| Sleeper user profile | Complete | `/users/:userId` |
| Current NFL leagues list | Complete | Discovery; prior-season fallback noted |
| Cross-league player portfolio | Complete with limitation | Roster snapshots, not full ownership evidence |
| Select league | Complete | |
| League overview | Complete | Career boards from assembled history |
| Current / former leaguemates | Complete | Membership status on members page |
| Manager profile | Complete with limitation | Top 3 most-rostered; no full player directory |
| Season history on manager | Complete | |
| Current roster | Complete | Tip-season snapshot |
| Compare two managers (H2H series) | Complete | |
| Overall H2H | Complete | |
| Playoff H2H | Complete | When bracket data exists |
| Rivalry classification | Complete | Documented formula in analytics docs |
| Playoff history | Complete | Championships / appearances from brackets |
| Historical season | Complete | |
| Matchup detail | Complete | |
| League player directory | Deferred intentionally | Stub empty states; too heavy |
| Per-player ownership pages | Deferred intentionally | Same |
| Draft hub | Complete | |
| Pick lineage | Complete with limitation | Unresolved labels when Sleeper is incomplete |
| Playoff implications | Complete with limitation | Current season, no divisions/median |
| Power rankings / awards | Deferred intentionally | Phase 19 optional |
| User accounts | Complete | Magic link, D1 accounts only, ADR-011 |
| Application database | Complete | D1 accounts only, ADR-011. No Sleeper history database |
| Tools (5) | Complete | Free behind sign-in |

## Data cases (code / fixtures)

| Case | Status |
|---|---|
| One-season league | Complete (history tests) |
| Long dynasty / chain cap | Complete with limitation (max chain length 30) |
| Changed owner / current / former / missing owner | Complete (membership tests) |
| Tied matchup | Complete (analytics fixtures) |
| Missing bracket | Complete with limitation (partial + warnings) |
| Changed league size | Complete (normalize / membership) |
| Incomplete current season | Complete | |
| Missing transaction history | Complete with limitation (ownership/drafts degrade) |
| Broken historical chain | Complete (stop walk, keep newer seasons) |

## Analytics reconciliation

Hand-calculated **fixtures** exist for records, H2H, rivalry, scoring, drafts, playoff implications, season stats. Not a substitute for the owner comparing one live league to Sleeper before a public launch post.

| Analytic | Status |
|---|---|
| Manager H2H record | Complete (fixtures) |
| Playoff record | Complete (fixtures) |
| H2H / playoff H2H | Complete (fixtures) |
| Rivalry | Complete (fixtures) |
| Championships | Complete with limitation (bracket-derived; no invented finishes) |
| Year-by-year finish | Complete with limitation (champion/runner-up; not full placement table) |
| Player share / portfolio | Complete with limitation |
| Repeat drafting | Complete (draft tests) |
| Player ownership evidence pages | Deferred intentionally |
| Pick lineage | Complete with limitation |
| Playoff implications | Complete (fixtures); live formats may disable |

## Responsive / a11y / performance

| Item | Status |
|---|---|
| 360–1440 layouts | Complete with limitation | Compact league nav, overflow-x tables, touch targets |
| Keyboard / labels / focus | Complete with limitation | Skip link; labeled inputs; focus-visible; table captions |
| Contrast | Complete with limitation | Dark theme tokens; not a WCAG certified audit |
| Reduced motion | Complete | `prefers-reduced-motion` |
| Duplicate Sleeper calls | Complete with limitation | Request memo + origin cache; cold league still heavy |
| Player catalog | Complete with limitation | Isolate + 7d cache; not fetched per page blindly |
| Bundle / long lists | Complete with limitation | No virtualizer; league sizes are small |

## Cloudflare

| Item | Status |
|---|---|
| Deploy + Worker API | Complete |
| Nested SPA routes | Complete |
| Refresh `?fresh=1` | Complete |
| No committed secrets | Complete | `.env` / `.dev.vars` gitignored |
| Rate limits / caching | Complete |

## Cleanup

| Item | Status |
|---|---|
| Fixture-only production product routes | Complete | Player pages are explicit empty states, not fake data |
| Debug logging | Complete | Sleeper logger only on slow/retry |
| Hardcoded test league IDs in production | Complete | Tests only |
| TODOs in src/worker | Complete | None found |
