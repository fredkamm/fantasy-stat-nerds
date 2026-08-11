# 7. Phase Overview

| Phase | Name |
|---|---|
| 00 | Repository Foundation, Project Documentation, and Architecture Lock |
| 01 | Vite React Application, TypeScript, Tailwind, and Cloudflare Local Setup |
| 02 | Design System, Responsive Shell, and Mock Product Pages |
| 03 | Sleeper API Client and Runtime Validation |
| 04 | Runtime Data Models, Normalization, and Calculation Foundation |
| 05 | Sleeper Username Search and League Discovery |
| 06 | Historical League Chain Retrieval and Assembly |
| 07 | Manager, Franchise, Ownership, and League Membership Resolution |
| 08 | Matchup Normalization and Core Statistics Engine |
| 09 | Sleeper User Profile and Cross-League Player Portfolio |
| 10 | League Overview and League Member Directory |
| 11 | League-Specific Manager Profiles and Current Rosters |
| 12 | Head-to-Head and Rivalry Engine |
| 13 | Playoff History and Season Explorer |
| 14 | League-Specific NFL Player Profiles and Ownership History |
| 15 | Draft History, Repeat Drafting, and Pick Lineage |
| 16 | League Settings History and Historical Context |
| 17 | Current-Season Playoff Implications |
| 18 | Request Efficiency, Optional Caching, and Cloudflare Production Deployment |
| 19 | Full QA, Performance, Accessibility, and MVP Release Audit |
| 20 | Optional Post-MVP Analytics: Power Rankings and Awards |

---

# PHASE 00
# Repository Foundation, Project Documentation, and Architecture Lock

## Prompt for Cursor

```text
Execute Phase 00 only.

Do not begin Phase 01.

OBJECTIVE

Create the repository documentation foundation and permanently record the core product and technical decisions before application code is built.

This project is Fantasy Stat Nerds.

It is an accountless Sleeper NFL fantasy football statistics application.

The owner will provide one implementation phase at a time. Do not assume you will have this complete build plan in future Cursor sessions. Your documentation must therefore preserve enough project context for future phases to continue safely.

LOCKED TECHNOLOGY

Frontend:
- React
- Vite
- TypeScript strict mode
- React Router

CSS:
- Tailwind CSS
- centralized CSS custom properties / design tokens
- small global stylesheet for theme and base behavior
- no CSS-in-JS
- no Sass unless a later documented technical requirement exists

Hosting:
- Cloudflare

Server/API:
- Cloudflare Workers

Database:

Database TypeScript layer:

Caching:
- short-lived Cloudflare-native caching may be used only to reduce repeated Sleeper requests
- cached values must expire and must never become a second source of truth

Background jobs:
- none required for the core architecture
- Cloudflare Queues may only be introduced later if a concrete Worker runtime limitation requires asynchronous work

Do not use:
- Next.js
- Redis
- BullMQ
- traditional long-running Node server

PRODUCT RULES

- No accounts.
- No login.
- No OAuth.
- No commissioner controls.
- No editing Sleeper data.
- No manual history editing.
- Sleeper is read-only.
- Browser first.
- NFL only initially.
- Sleeper only initially.
- Future provider expansion should remain possible.
- The home page begins with Sleeper username entry.
- The main value is statistics Sleeper does not expose or does not expose well.
- H2H, playoff H2H, manager history, player portfolio, player ownership history, and historical league analytics are major priorities.
- Do not spend early development time recreating basic Sleeper features unless needed to support these analytics.

REQUIRED WORK

1. Inspect the current repository.
2. Document whether the repository is empty or contains existing code.
3. Create:

/docs
/docs/analytics
/docs/api
/docs/architecture
/docs/decisions
/docs/deployment
/docs/future
/docs/phases
/docs/testing

4. Create /docs/PROJECT_CONTEXT.md.

PROJECT_CONTEXT.md must permanently document:
- product name
- product purpose
- target user
- accountless behavior
- Sleeper NFL scope
- read-only behavior
- username-first entry flow
- priority features
- non-priority features
- React + Vite requirement
- TypeScript requirement
- Tailwind CSS requirement
- Cloudflare hosting requirement
- Workers API architecture
- explicit no-application-database architecture
- Sleeper as sole source of truth
- manager versus franchise distinction
- data-integrity rules
- future multi-provider possibility
- requirement that Cursor works one phase at a time

5. Create /docs/CURRENT_STATUS.md.

Initial contents:
- current phase: Phase 00
- completed phases: none
- next phase: Phase 01
- repository state
- Cloudflare state
- Sleeper endpoint state
- unresolved decisions
- active risks
- exact first task for Phase 01

6. Create architecture documents:

/docs/architecture/SYSTEM_OVERVIEW.md
/docs/architecture/FRONTEND_ARCHITECTURE.md
/docs/architecture/CLOUDFLARE_ARCHITECTURE.md
/docs/architecture/DATA_FLOW.md
/docs/architecture/FUTURE_PROVIDER_ARCHITECTURE.md

7. Create initial runtime data-model document:

/docs/architecture/RUNTIME_DATA_MODEL.md

This is not a database schema. It must define the TypeScript/runtime concepts used while transforming Sleeper responses. The runtime model document must distinguish:
- Sleeper user
- manager
- league
- continuing league series
- league season
- season member
- franchise
- season roster
- ownership tenure
- matchup source row
- normalized matchup
- player
- draft
- draft pick
- future pick ownership / lineage
- sync run

8. Create:

/docs/api/SLEEPER_API_PLAN.md
/docs/testing/TESTING_STRATEGY.md
/docs/analytics/ANALYTICS_SCOPE.md
/docs/deployment/CLOUDFLARE_DEPLOYMENT_PLAN.md

9. Create architecture decision records for:
- React + Vite
- Tailwind CSS
- Cloudflare Workers
- no user authentication
- manager versus franchise separation
- server-side Sleeper access through our Worker API
- no database persistence layer
- no Redis/BullMQ

10. Create basic repository metadata if needed:
- README.md
- .gitignore
- .editorconfig

11. Do not scaffold the full Vite application yet.
12. Do not install the full application dependency set.
13. Do not create product pages.
14. Do not call Sleeper.

ACCEPTANCE CRITERIA

- /docs exists.
- PROJECT_CONTEXT.md is detailed enough that a new Cursor session can understand the product without this phase prompt.
- React + Vite is explicitly recorded.
- Tailwind CSS is explicitly recorded.
- Cloudflare is explicitly recorded as the host/runtime platform.
- Accountless username-first behavior is explicitly recorded.
- Major product priorities are explicitly recorded.
- Manager and franchise are explicitly separate.
- CURRENT_STATUS.md points to Phase 01.
- No application feature development has begun.

MANDATORY END-OF-PHASE DOCUMENTATION

Create:

/docs/phases/PHASE-00-COMPLETION.md

Use the required completion format.

Update:

/docs/CURRENT_STATUS.md

The "First Task For The Next Phase" must tell Phase 01 to read PROJECT_CONTEXT.md, CURRENT_STATUS.md, and PHASE-00-COMPLETION.md before scaffolding the Vite project.

Stop after documentation is complete.
Do not begin Phase 01.
```

---

# PHASE 01
# Vite React Application, TypeScript, Tailwind, and Cloudflare Local Setup

## Prompt for Cursor

```text
Execute Phase 01 only.

Do not begin Phase 02.

BEFORE WRITING CODE

Read:
- /docs/PROJECT_CONTEXT.md
- /docs/CURRENT_STATUS.md
- /docs/phases/PHASE-00-COMPLETION.md
- relevant architecture decisions

Confirm from those documents that the stack remains:
- React
- Vite
- TypeScript
- React Router
- Tailwind CSS
- Cloudflare Workers

OBJECTIVE

Create the functioning local application foundation and quality gates using Vite, React, TypeScript, Tailwind CSS, and the Cloudflare development runtime.

REQUIRED WORK

1. Initialize the Vite React TypeScript application.

2. Configure strict TypeScript.

3. Add React Router.

4. Configure Tailwind CSS as the primary styling system.

5. Create:

src/styles/globals.css

Use it for:
- Tailwind import / integration
- CSS variables
- body defaults
- typography defaults
- focus defaults
- background / text defaults

6. Create centralized initial design tokens using CSS variables.

Do not spend time finalizing branding.

7. Configure Cloudflare development tooling.

The application should support:
- frontend Vite development
- Worker API development
- local Cloudflare-compatible runtime
- eventual static asset deployment through Cloudflare

8. Create the Worker API foundation.

Add a minimal endpoint such as:

GET /api/health

Response should be typed JSON.

9. Ensure frontend routing and API routing do not conflict.

10. Create environment handling.

Add:
- safe example environment file if applicable
- validated server-side environment access
- clear distinction between public Vite variables and Worker-only secrets

11. Configure:
- ESLint
- Prettier
- TypeScript checks
- Vitest
- React Testing Library

12. Add Playwright if the setup is stable and straightforward.

13. Create root scripts for:
- dev
- build
- preview
- lint
- typecheck
- test
- test:unit
- test:e2e when Playwright exists
- format
- format:check
- deploy or deploy:preview only if Cloudflare tooling can support it cleanly at this stage

14. Build a minimal technical app shell proving:
- React renders
- routing works
- Tailwind works
- Worker API works

15. Do not build real Fantasy Stat Nerds product pages.
16. Do not call Sleeper.

TESTS

At minimum test:
- application mounts
- one route renders
- /api/health returns expected structure
- TypeScript compilation
- production build

ACCEPTANCE CRITERIA

- Vite dev server works.
- React renders.
- React Router works.
- Tailwind styles render.
- TypeScript strict mode passes.
- Worker API responds locally.
- build passes.
- lint passes.
- tests pass.
- no Next.js code exists.
- no unnecessary backend server exists.

DOCUMENTATION

Update architecture documents if implementation details differ from Phase 00 assumptions.

Create:
/docs/phases/PHASE-01-COMPLETION.md

Update:
/docs/CURRENT_STATUS.md

The first task for Phase 02 must be to inspect the working Vite shell and build the reusable design system and mock product layouts.

Stop.
```

---

# PHASE 02
# Design System, Responsive Shell, and Mock Product Pages

## Prompt for Cursor

```text
Execute Phase 02 only.

Do not begin Phase 03.

BEFORE WRITING CODE

Read:
- PROJECT_CONTEXT.md
- CURRENT_STATUS.md
- PHASE-01-COMPLETION.md
- FRONTEND_ARCHITECTURE.md

OBJECTIVE

Build the reusable visual system and responsive product structure before connecting Sleeper data.

The site should feel like a clean fantasy statistics product, not an admin dashboard and not a copy of Sleeper.

CSS RULES

- Tailwind CSS is the primary styling system.
- Keep reusable theme values in CSS custom properties.
- Avoid unnecessary standalone CSS files.
- No CSS-in-JS.
- Build mobile intentionally.
- Minimum interactive target approximately 44px where practical.
- Do not rely only on hover.
- Do not use color as the only meaning indicator.

REQUIRED COMPONENTS

Create reusable components for:
- button
- icon button
- text input
- search input
- select
- combobox
- tabs
- card
- stat card
- profile / avatar card
- badge
- tooltip
- dialog
- mobile drawer
- skeleton
- empty state
- error state
- loading state
- stale-data state
- responsive table wrapper
- mobile stat list
- section header
- breadcrumb
- page header

APPLICATION SHELL

Create:
- site header
- main content container
- footer
- league header
- league navigation
- mobile league navigation

MOCK ROUTES

Use fixture data only.

Create mock versions of:

1. Home
   - Fantasy Stat Nerds name
   - one obvious Sleeper username field
   - concise product explanation

2. Sleeper user profile
   - username
   - avatar
   - league cards
   - mock player portfolio preview

3. League overview

4. League members

5. Manager profile

6. Head-to-head / rivalry view

7. Season page

8. Player profile inside a league

9. Draft page

10. League settings history

Design around the information hierarchy that later phases will use.

RESPONSIVE TEST WIDTHS

Verify:
- 360px
- 390px
- 768px
- 1024px
- 1440px

Do not allow accidental horizontal overflow.

ACCEPTANCE CRITERIA

- Major page structures exist.
- Home is simple and username-first.
- Mobile is usable.
- Design primitives are reusable.
- Tailwind usage is consistent.
- CSS token strategy is centralized.
- No real Sleeper calls occur.
- Tests and build pass.

MANDATORY DOCUMENTATION

Create:
PHASE-02-COMPLETION.md

Include visual verification notes for each target width.

Update CURRENT_STATUS.md.

First task for Phase 03:
Build the typed Sleeper API client without changing product UI.

Stop.
```

---

# PHASE 03
# Sleeper API Client and Runtime Validation

## Prompt for Cursor

```text
Execute Phase 03 only.

Do not begin Phase 04.

BEFORE WRITING CODE

Read prior documentation.

OBJECTIVE

Build a reusable, typed, defensive Sleeper API client that runs from the Cloudflare Worker API layer and is not called directly from React components.

OFFICIAL API BASE

https://api.sleeper.app/v1

REQUIRED ENDPOINT WRAPPERS

Implement typed functions for:

- GET /user/{username_or_user_id}
- GET /user/{user_id}/leagues/nfl/{season}
- GET /league/{league_id}
- GET /league/{league_id}/users
- GET /league/{league_id}/rosters
- GET /league/{league_id}/matchups/{week}
- GET /league/{league_id}/winners_bracket
- GET /league/{league_id}/losers_bracket
- GET /league/{league_id}/drafts
- GET /draft/{draft_id}
- GET /draft/{draft_id}/picks
- GET /draft/{draft_id}/traded_picks
- GET /league/{league_id}/traded_picks
- GET /league/{league_id}/transactions/{round}
- GET /state/nfl
- GET /players/nfl

VALIDATION

Use a runtime schema library compatible with the stack.

Preferred:
- Zod

Rules:
- validate fields actually consumed.
- tolerate unknown extra fields.
- preserve raw payloads where useful.
- normalize missing and null fields carefully.
- do not assume historical payloads are identical.

CLIENT REQUIREMENTS

Implement:
- request timeout
- request abort
- typed errors
- reasonable retry behavior for transient failures
- no repeated retry loop for permanent 404
- status handling
- request duration instrumentation
- endpoint label
- safe logs
- bounded concurrency helper

Create errors similar to:
- SleeperNotFoundError
- SleeperRateLimitError
- SleeperValidationError
- SleeperUnavailableError
- SleeperRequestError

Do not expose raw internal errors to the browser.

TESTING

Create sanitized fixtures for each used endpoint.

Test:
- normal response
- missing optional fields
- unknown fields
- malformed response
- 404
- 429
- 5xx
- timeout
- retry behavior

Add an optional live smoke test that normal CI does not depend on.

DOCUMENTATION

Create / update:
- /docs/api/SLEEPER_API_PLAN.md
- /docs/api/SLEEPER_FIELD_MAPPING.md
- /docs/api/SLEEPER_ERROR_HANDLING.md

ACCEPTANCE CRITERIA

- Every planned Sleeper endpoint has a typed wrapper.
- runtime validation exists.
- React does not call Sleeper directly.
- transient errors are handled.
- fixtures cover endpoint behavior.
- tests and build pass.

END DOCUMENTATION

Create PHASE-03-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 04 task:
Create the runtime TypeScript data models and normalization layer around the validated Sleeper data and product identity rules.

Stop.
```

---

# PHASE 04
# Runtime Data Models, Normalization, and Calculation Foundation

## Prompt for Cursor

```text
Execute Phase 04 only.

Do not begin Phase 05.

BEFORE WRITING CODE

Read:
- /docs/PROJECT_CONTEXT.md
- /docs/CURRENT_STATUS.md
- /docs/phases/PHASE-03-COMPLETION.md
- /docs/api/SLEEPER_FIELD_MAPPING.md
- relevant architecture documents

OBJECTIVE

Create the TypeScript runtime models and normalization layer that transform raw Sleeper API responses into stable application data structures used by Fantasy Stat Nerds.

THERE IS NO APPLICATION DATABASE.

Fantasy Stat Nerds does not persist league history, managers, matchups, drafts, rosters, or analytics.

Sleeper remains the sole source of truth.

The app fetches data from Sleeper, normalizes it in memory, calculates statistics, and displays the results.

Do not add:
- Drizzle
- SQLite persistence
- database migrations
- repositories
- CRUD layers
- saved historical records

RUNTIME MODEL GOAL

External Sleeper response types and internal application models must be separate.

Sleeper payloads may be inconsistent or contain fields the UI does not need.

Create internal TypeScript types / schemas for concepts such as:

- SleeperUser
- LeagueSummary
- LeagueHistory
- LeagueSeason
- SeasonMember
- Manager
- Franchise
- SeasonRoster
- OwnershipTenure
- MatchupEntry
- NormalizedMatchup
- PlayoffBracketMatch
- Player
- Draft
- DraftPick
- TradedPick
- Transaction
- UserPortfolio
- PlayerShare
- RivalryResult
- ManagerCareerStats
- PlayoffStats

These are runtime/domain models only.

NORMALIZATION LAYER

Create dedicated normalization functions that convert Sleeper responses into internal application data.

Examples:

- normalizeSleeperUser()
- normalizeLeague()
- normalizeLeagueUsers()
- normalizeRosters()
- normalizeMatchupEntries()
- normalizeDraft()
- normalizeDraftPicks()
- normalizeTransactions()
- normalizeTradedPicks()
- normalizePlayerCatalog()

Do not put this logic inside React components.

IDENTITY RULES

Manager identity:
- Sleeper user_id

Do not use:
- username
- display name
- team name
- roster ID

as permanent manager identity.

Franchise identity is a calculated league-history concept, not a stored database row.

A franchise may be inferred across connected seasons when roster continuity is defensible.

OWNER REPLACEMENT

The runtime model must be capable of representing:

2022 roster 4 -> Mike
2023 roster 4 -> Mike
2024 roster 4 -> Tony

Required interpretation:

- Mike's manager history contains 2022 and 2023.
- Tony's manager history begins in 2024.
- the logical franchise may span all three seasons.
- Mike and Tony remain separate managers.

RAW PAYLOAD HANDLING

Do not persist raw API payloads.

During a request or calculation pipeline, raw responses may remain available in memory for:
- debugging
- normalization
- data-quality inspection

Do not create permanent raw-payload storage.

DATA AVAILABILITY

Create a standard approach for:
- missing field
- unavailable source data
- malformed source group
- unsupported league format
- partial historical chain
- API request failure

Use explicit unavailable / partial states rather than fake zeros.

PURE FUNCTIONS

Normalization and identity-resolution functions should be deterministic and testable.

TESTING

Create fixture-based tests for:
- changed username
- changed display name
- replacement owner
- missing owner
- co-owner
- missing optional fields
- unusual roster count
- malformed matchup input
- unknown Sleeper fields

DOCUMENTATION

Create or update:

/docs/architecture/RUNTIME_DATA_MODEL.md
/docs/architecture/DATA_NORMALIZATION.md

Clearly state in both documents:

"Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Internal models exist only at runtime to transform and calculate Sleeper data."

ACCEPTANCE CRITERIA

- no database package exists.
- no D1 configuration exists.
- no migrations exist.
- external Sleeper types are separated from internal domain types.
- normalization functions are reusable.
- manager and franchise concepts are representable without persistence.
- owner replacement can be represented correctly.
- malformed / missing data is handled explicitly.
- tests and build pass.

MANDATORY DOCUMENTATION

Create:
/docs/phases/PHASE-04-COMPLETION.md

Update:
/docs/CURRENT_STATUS.md

First task for Phase 05:
Use the Sleeper client and runtime normalization layer to implement the real username-first league discovery flow.

Stop.
```

---

# PHASE 05
# Sleeper Username Search and League Discovery

## Prompt for Cursor

```text
Execute Phase 05 only.

Do not begin Phase 06.

OBJECTIVE

Implement the real entry flow for Fantasy Stat Nerds.

The homepage remains intentionally simple.

PRIMARY FLOW

1. User opens the home page.
2. User enters Sleeper username.
3. App resolves the Sleeper user.
4. App displays the Sleeper profile.
5. App displays their relevant NFL leagues.
6. User chooses a league.
7. App navigates into the league experience.

USERNAME IS THE PRIMARY ENTRY METHOD.

Do not clutter the home page with unnecessary controls.

REQUIRED WORK

1. Replace mock home search with real form.

2. Validate username input.

3. Add Worker API endpoint for username lookup.

4. Resolve:
- Sleeper user_id
- username
- display name
- avatar

5. Retrieve NFL state.

6. Retrieve user leagues for the current Sleeper NFL league season.

7. Where necessary for useful league discovery, inspect adjacent season information without creating excessive calls.

8. Display league cards with useful information:
- league name
- season
- avatar when available
- league size
- status
- league type information when reliably available

9. Keep the resolved user and league data in application state / request state as needed. Do not persist it to an application database.

10. Create public user route.

Example conceptual route:
- /user/:sleeperUserId or stable equivalent

Do not rely on mutable username as the permanent route identity if it can be avoided.

11. Create initial league route.

12. For a league that has not been historically imported:
- show an honest state
- allow the next phase's import system to be connected cleanly
- do not display fake analytics

13. Error states:
- username not found
- invalid input
- no NFL leagues
- Sleeper unavailable
- malformed response

14. Loading states must work on mobile.

TESTING

Test:
- valid user
- invalid user
- user with multiple leagues
- user with no leagues
- unavailable Sleeper API
- route navigation

ACCEPTANCE CRITERIA

- Homepage is username-first and simple.
- Real Sleeper username lookup works.
- League list works.
- No account is created.
- stable Sleeper user_id is used as the durable identity in calculations.
- no fake historical statistics appear.
- tests and build pass.

DOCUMENTATION

Create PHASE-05-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 06 task:
Starting from a selected Sleeper league ID, follow previous_league_id and import connected historical seasons.

Stop.
```

---

# PHASE 06
# Historical League Chain Retrieval and Assembly

## Prompt for Cursor

```text
Execute Phase 06 only.

Do not begin Phase 07.

OBJECTIVE

Retrieve the connected historical seasons for a selected Sleeper league and assemble them into a runtime league-history object used by later calculations.

THERE IS NO IMPORT DATABASE.

Do not save league history.

Sleeper remains the source of truth.

The historical chain is fetched when needed, normalized in memory, calculated, and displayed.

HISTORICAL CHAIN

Starting from the selected league ID:

1. fetch the selected league.
2. add league_id to an in-memory visited set.
3. normalize the season.
4. read previous_league_id.
5. fetch the previous league when valid.
6. continue until:
   - previous ID is missing
   - null
   - empty
   - zero-like
   - invalid
   - unavailable
   - repeated
   - safe maximum chain length reached

Detect cycles.

A failure in one old season must not erase already retrieved newer seasons.

RUNTIME LEAGUE HISTORY

Build a runtime structure similar to:

LeagueHistory
- requestedLeagueId
- seasons[]
- warnings[]
- partialData
- requestSummary

Each season can contain the source data required for later phases.

PER-SEASON DATA RETRIEVAL

Retrieve as needed:

- league metadata
- league users
- rosters
- matchup weeks
- winners bracket
- losers bracket
- league drafts
- draft metadata
- draft picks
- draft traded picks
- league traded picks
- transaction rounds / weeks needed for player ownership or pick lineage
- scoring settings
- roster positions
- league settings

Do not request every possible endpoint simply because it exists.

Create endpoint-grouping helpers so future routes can request only the data they need.

Example conceptual groups:

- leagueIdentityData
- leagueMemberData
- matchupHistoryData
- playoffData
- draftData
- transactionHistoryData
- settingsHistoryData

REQUEST EFFICIENCY

A major requirement is avoiding unnecessary Sleeper API traffic.

Implement:

- bounded concurrency
- request deduplication within one user request / calculation flow
- shared promises or request memoization where appropriate
- endpoint-group helpers
- safe request counts

Do not call the same Sleeper endpoint repeatedly while building one page.

MATCHUP WEEK DISCOVERY

Do not hardcode a specific regular-season length.

Determine reasonable week bounds from:
- league settings
- playoff start week
- current NFL state for current season
- defensive fallback bounds

Avoid unnecessary empty-week requests.

TRANSACTION RANGE DISCOVERY

Use defensible round / week limits.

Do not fetch huge arbitrary ranges.

PARTIAL FAILURE

Critical failure:
- selected league cannot be identified

Non-critical historical failure:
- record warning
- retain valid retrieved seasons
- mark result partial
- continue where safe

CURRENT VS HISTORICAL

Distinguish:
- current / active season
- completed historical seasons

This distinction may later affect short-lived cache durations, but nothing is permanently saved.

OPTIONAL SHORT-LIVED CACHE

Do not add persistent storage.

If the same page flow would immediately repeat expensive identical Sleeper calls, a short-lived Cloudflare cache may be used only if:
- it expires automatically
- Sleeper remains source of truth
- failure to cache does not break functionality
- it is documented

Do not introduce D1, KV, or Queues in this phase unless an actual technical need exists.

TEST FIXTURES

Test:
- one-season league
- multi-season league
- long dynasty history
- historical cycle
- broken previous league
- renamed league
- roster count change
- incomplete current season
- partial endpoint failure

ACCEPTANCE CRITERIA

- selected league history can be assembled from connected seasons.
- no league history is written to a database.
- historical chain is chronological.
- cycles are safe.
- repeated endpoint calls within one flow are deduplicated.
- partial old-season failures preserve valid newer data.
- request counts are inspectable in development.
- tests pass.

DOCUMENTATION

Update:
- /docs/architecture/DATA_FLOW.md
- Sleeper endpoint documentation
- runtime model documentation

Create:
/docs/phases/PHASE-06-COMPLETION.md

Update:
/docs/CURRENT_STATUS.md

First task for Phase 07:
Use the assembled runtime league history to resolve stable managers, franchises, ownership changes, and current versus former league members entirely in memory.

Stop.
```

---

# PHASE 07
# Manager, Franchise, Ownership, and League Membership Resolution

## Prompt for Cursor

```text
Execute Phase 07 only.

Do not begin Phase 08.

OBJECTIVE

Correctly resolve who participated in the league, when they participated, what franchise they controlled, and whether they are a current or former league member.

This phase must be extremely careful.

MANAGER IDENTITY

Primary durable identity:
- Sleeper user_id

Preserve:
- current username
- current display name
- current avatar

Season snapshots:
- username during season when available
- display name
- team name
- avatar
- metadata

FRANCHISE IDENTITY

Franchise is separate from manager.

Initial continuity rule:
- same connected league series
- same roster_id across adjacent seasons
- no contradictory evidence

Return continuity method and confidence in the calculated runtime result.

Do not use team name as continuity evidence.

OWNER REPLACEMENT EXAMPLE

2022:
roster 4 -> Mike

2023:
roster 4 -> Mike

2024:
roster 4 -> Tony

Required:
- Mike receives 2022 and 2023 manager history.
- Tony receives 2024 onward.
- franchise can span all three seasons if continuity remains credible.
- Mike and Tony are never merged.

CURRENT VS FORMER MEMBERS

Create a clear determination for:
- active/current league member
- former league member / league alumni
- unresolved / missing owner where necessary

A manager who played historically but is not in the current league must remain visible under former members.

CO-OWNERS

Preserve co-owner information.

For default first-release manager record attribution:
- primary owner receives standard manager results.
- co-owner participation should be displayed but must not duplicate wins.

MISSING OWNERS

If a roster has no resolvable owner:
- preserve roster
- preserve franchise history where possible
- mark owner unavailable
- do not manufacture a fake person

TESTS

Test:
- username changes
- display-name changes
- team-name changes
- replacement owner
- returning original owner
- former member
- new member
- missing user entry
- co-owner
- league expansion / contraction

ACCEPTANCE CRITERIA

- manager identity is stable.
- former managers remain available.
- current managers are distinguishable.
- franchise history does not contaminate manager history.
- owner replacements are correct.
- tests pass.

DOCUMENTATION

Update:
- DATA_MODEL.md
- identity / franchise decision docs

Create PHASE-07-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 08 task:
Normalize matchup rows and build the tested statistical engine that all H2H, records, playoff, and manager pages will use.

Stop.
```

---

# PHASE 08
# Matchup Normalization and Core Statistics Engine

## Prompt for Cursor

```text
Execute Phase 08 only.

Do not begin Phase 09.

OBJECTIVE

Turn raw Sleeper matchup rows into reliable normalized games and implement the foundational statistics engine.

MATCHUP EFFECTIVE SCORE

Use custom score override when Sleeper explicitly supplies one.

A valid zero override is still valid.

Do not treat zero as null.

PAIRING

Rows with same valid matchup_id belong together.

Possible results:
- two-team matchup
- bye
- incomplete
- malformed
- unknown

Do not count malformed matchups as ordinary games.

COMPLETION

Determine whether a matchup was actually completed.

Do not assume score zero means unplayed.

STAGE

Classify:
- regular season
- playoffs
- consolation
- unknown

Use:
- league settings
- playoff start week
- bracket data

CORE ANALYTICS

Implement pure TypeScript functions for:

Manager:
- games
- wins
- losses
- ties
- winning percentage
- regular season record
- playoff record
- points for
- points against
- points per game
- average margin

Head-to-head:
- games
- wins per manager
- losses
- ties
- regular-season record
- playoff record
- total points
- point differential
- average score
- average margin
- current streak
- longest streak
- chronological meetings

Season:
- manager season record
- season finish when determinable
- playoff appearance
- championship
- runner-up
- playoff wins / losses

League:
- championships
- total career wins
- playoff wins
- playoff win percentage
- basic scoring records

NOTABLE MATCHUPS

Support:
- closest game
- largest margin
- highest combined score
- highest losing score
- lowest winning score

TIES

Compare full stored score precision.

Do not round before determining tie.

TESTS

Use hand-calculated fixtures.

Include:
- decimal scores
- tie
- zero custom score
- missing owner
- replacement owner
- bye
- incomplete matchup
- malformed group
- playoff matchup

ANALYTICS DOCUMENTATION

Create:
/docs/analytics/ANALYTICS_DEFINITIONS.md

Every formula and exclusion rule used by product UI must live there.

ACCEPTANCE CRITERIA

- matchup normalization is deterministic.
- manager records do not include replacement owner's games.
- playoff and regular-season records are separate.
- H2H values are testable.
- missing data is explicit.
- tests pass.

DOCUMENTATION

Create PHASE-08-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 09 task:
Build the cross-league Sleeper user portfolio using current league rosters while reusing cached player metadata and avoiding unnecessary player endpoint calls.

Stop.
```

---

# PHASE 09
# Sleeper User Profile and Cross-League Player Portfolio

## Prompt for Cursor

```text
Execute Phase 09 only.

Do not begin Phase 10.

OBJECTIVE

Build one of Fantasy Stat Nerds' signature non-league-specific features:

The Sleeper user profile and cross-league player portfolio.

USER PROFILE

Display:
- avatar
- display name
- username
- number of currently discovered NFL leagues
- current league cards

Do not create an account.

PORTFOLIO DEFINITION

The portfolio represents current player ownership across the user's currently discovered Sleeper leagues.

Example:

User is in 7 leagues.

Justin Jefferson appears on the user's current roster in 4 leagues.

Display:
- Justin Jefferson
- 4 shares
- 4 of 7 leagues
- percentage if useful
- league list / drilldown

CALCULATION

For each selected user's current league:
1. identify the roster owned by that Sleeper user.
2. collect current player IDs.
3. aggregate each player across leagues.
4. count one league as one share.
5. do not count the same player more than once inside one league.
6. clearly distinguish current portfolio from historical ownership.

PLAYER METADATA

Do not repeatedly call /players/nfl for each player.

Use a reusable player catalog response with short-lived caching or request-level memoization.

If the full player catalog has not yet been implemented:
- implement controlled short-lived caching or request memoization for the player catalog.
- give it a sensible expiration because the endpoint is large.
- never call it once per player or once per component.

PORTFOLIO UI

Include:
- total current leagues
- total unique players
- player cards or table
- player name
- position
- NFL team
- number of shares
- portfolio percentage
- leagues owned in

Filters:
- position
- minimum shares
- league

Sorting:
- most shares
- player name
- position

MOBILE

Cards should be usable on a narrow phone.

LEAGUE LINKS

Each league occurrence should link into the relevant Fantasy Stat Nerds league.

DATA QUALITY

If some leagues could not be loaded:
- disclose that portfolio is based on X of Y leagues.
- do not silently treat missing league data as zero ownership.

TESTS

Test:
- one league
- many leagues
- duplicate player across leagues
- no roster in one league
- missing player metadata
- partial league failure

ACCEPTANCE CRITERIA

- user profile works.
- portfolio shows real current shares.
- player catalog is not fetched per player and is not permanently stored.
- no account needed.
- league drilldown works.
- tests pass.

DOCUMENTATION

Document portfolio calculation in analytics docs.

Create PHASE-09-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 10 task:
Replace league mock overview with real historical data and build active versus former league-member navigation.

Stop.
```

---

# PHASE 10
# League Overview and League Member Directory

## Prompt for Cursor

```text
Execute Phase 10 only.

Do not begin Phase 11.

OBJECTIVE

Build the primary league landing page and manager directory using imported data.

LEAGUE OVERVIEW

Display useful historical information without attempting to duplicate Sleeper's live league dashboard.

Suggested sections:

- league identity
- seasons tracked
- latest completed champion
- current season status
- number of current members
- number of former members
- total historical matchups
- playoff history summary
- championships leaderboard preview
- career wins preview
- playoff wins preview
- top qualified rivalries preview
- season timeline
- recent / current roster context only where useful

Do not overload the overview.

MEMBER DIRECTORY

Separate:

CURRENT LEAGUEMATES
and
FORMER LEAGUEMATES / LEAGUE ALUMNI

Current determination should be based on latest connected season membership.

Manager card can include:
- avatar
- display name
- current team name if relevant
- seasons
- career record
- playoff record
- championships

Do not merge alumni into current members.

NAVIGATION

League navigation should prioritize:
- Overview
- Leaguemates
- H2H / Rivalries
- Seasons / Playoffs
- Players
- Drafts
- Settings

Additional items only if supported.

ROUTES

Use stable league identifiers.

Use stable Sleeper identifiers in public routes when appropriate. Do not invent opaque internal IDs when Sleeper already provides a stable identifier.

RESPONSIVE

Ensure cards remain useful on mobile.

ACCEPTANCE CRITERIA

- real Sleeper league data renders.
- current and former managers are separate.
- major historical stats are visible.
- league navigation works.
- no fake data.
- tests pass.

DOCUMENTATION

Create PHASE-10-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 11 task:
Build league-specific manager profiles with current roster, season-by-season finishes, career statistics, playoff statistics, and player-history previews.

Stop.
```

---

# PHASE 11
# League-Specific Manager Profiles and Current Rosters

## Prompt for Cursor

```text
Execute Phase 11 only.

Do not begin Phase 12.

OBJECTIVE

Create the detailed profile for one Sleeper manager within one selected league.

This page is league-specific.

It must not accidentally combine statistics from unrelated leagues.

PROFILE HEADER

Display:
- avatar
- current display name
- current / former league status
- current team name if applicable
- seasons participated
- championship count

CURRENT ROSTER

For a current member display:
- current players
- starters / bench only if useful and reliable
- player position
- NFL team

For alumni:
- clearly state that they are not a current member
- do not fabricate a current roster

CAREER IN THIS LEAGUE

Display:
- seasons
- games
- wins
- losses
- ties
- winning percentage
- regular-season record
- playoff record
- playoff winning percentage
- playoff appearances
- championships
- runner-up finishes
- total points
- points per game

YEAR-BY-YEAR HISTORY

Create season timeline / table showing:
- season
- record
- final finish
- playoff result
- championship status
- franchise / team name that season

Example:
2023 | 8-6 | 3rd
2024 | 11-3 | Champion
2025 | 7-7 | 6th

Do not claim exact placement when source does not support it.

H2H PREVIEW

Show top:
- most played opponents
- closest qualified rivalries
- playoff opponents

Full functionality comes in Phase 12.

PLAYER HISTORY PREVIEW

Prepare sections for:
- players drafted multiple times
- players rostered in multiple season snapshots

Do not overclaim exact ownership duration yet.

HISTORICAL NAMES

If display or team names changed, make this understandable without clutter.

ACCEPTANCE CRITERIA

- manager page only reflects this league.
- replacement owner statistics are not mixed.
- alumni pages work.
- current roster works.
- season-by-season finishes work.
- tests pass.

DOCUMENTATION

Create PHASE-11-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 12 task:
Build the full H2H system and a rivalry qualification algorithm that rewards competitiveness and meaningful playoff meetings rather than one-sided series.

Stop.
```

---

# PHASE 12
# Head-to-Head and Rivalry Engine

## Prompt for Cursor

```text
Execute Phase 12 only.

Do not begin Phase 13.

OBJECTIVE

Build one of the most important features in Fantasy Stat Nerds:

All-time manager head-to-head history and meaningful rivalry detection.

H2H EXPERIENCE

Allow Manager A and Manager B selection.

Display:

Overall:
- total meetings
- Manager A wins
- Manager B wins
- ties
- win percentage
- total points
- point differential

Regular season:
- record
- meetings

Playoffs:
- playoff meetings
- playoff record
- elimination results where determinable
- championship meetings where determinable

Series:
- current streak
- longest streak
- most recent meeting
- closest game
- biggest win by each manager
- highest combined score
- chronological matchup history

RIVALRY PRINCIPLE

Frequent games do not automatically equal rivalry.

A one-sided series should normally rank lower.

Example:
7-2 with no meaningful playoff history should generally not be treated as stronger than 5-5 with a 1-1 playoff record.

Create a transparent rivalry qualification / scoring model.

The exact weights may be tuned, but it should use understandable factors such as:

1. Competitiveness
   - closeness of H2H record

2. Number of meetings
   - enough history to matter

3. Playoff meetings
   - higher importance than regular-season meetings

4. Playoff competitiveness
   - split playoff outcomes increase rivalry value

5. Championship / elimination significance
   - bonus when source data proves meaningful postseason stakes

6. Score competitiveness
   - optional secondary factor

Do not use vague AI judgment.

RIVALRY SCORE

Create a documented formula.

Display why a matchup qualifies.

Possible labels:
- Strong Rivalry
- Rivalry
- Competitive Series
- One-Sided Series

Avoid insulting labels.

Do not call every matchup a rivalry.

MINIMUM SAMPLE

Require configurable minimum total meetings for normal rivalry qualification.

Allow playoff importance to elevate smaller samples only when clearly justified.

RIVALRY BOARD

For a selected manager:
- list every opponent
- record
- games
- playoff record
- rivalry score / classification
- current streak

Sort:
- strongest rivalry
- closest record
- most meetings
- most playoff meetings
- largest advantage

COMPARISON

Support optional side-by-side comparison of more than two managers for high-level career stats.

Do not let multi-manager comparison distract from the core H2H experience.

TESTS

Create hand-calculated rivalry fixtures:
- 5-5 plus 1-1 playoffs
- 7-2 no playoffs
- 3-3
- 2-2 with championship meetings
- 10-10
- 8-8 but no playoff games
- tiny sample
- replacement owner

ACCEPTANCE CRITERIA

- H2H is correct.
- playoff H2H is separate.
- one-sided series do not dominate rivalry ranking merely due to meetings.
- rivalry formula is visible and documented.
- chronological games link to evidence.
- tests pass.

DOCUMENTATION

Update ANALYTICS_DEFINITIONS.md with rivalry formula.

Create PHASE-12-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 13 task:
Build complete season and playoff history using normalized matchups and Sleeper bracket data.

Stop.
```

---

# PHASE 13
# Playoff History and Season Explorer

## Prompt for Cursor

```text
Execute Phase 13 only.

Do not begin Phase 14.

OBJECTIVE

Make historical Sleeper seasons easier to understand than Sleeper's existing history presentation while providing deeper playoff statistics.

SEASON LIST

Display connected seasons chronologically.

For each:
- season
- champion
- runner-up when known
- league size
- playoff size when known

SEASON PAGE

Display:
- season summary
- regular-season standings
- points
- final finish where known
- playoff teams
- champion
- runner-up
- playoff bracket
- weekly matchups
- major season records

PLAYOFF HISTORY

League-wide playoff leaderboard:
- playoff appearances
- playoff games
- playoff wins
- playoff losses
- playoff winning percentage
- championships
- runner-up finishes

Use minimum samples where appropriate.

BRACKET

Create a clean playoff bracket or round-based visualization.

Also provide an accessible table / list version.

Do not force an incorrect bracket shape onto unusual league formats.

If bracket data is missing:
- show unavailable
- preserve other season information

MATCHUP DETAIL

Create historical matchup detail route.

Display:
- managers
- franchise context
- week
- stage
- score
- winner
- margin
- playoff significance
- H2H series context
- player scoring when source includes it

SEASON-BY-SEASON MANAGER FINISH

Ensure manager profiles can link directly to a season.

PLAYOFF RECORD H2H

Ensure playoff matchup detail feeds Phase 12 H2H evidence.

ACCEPTANCE CRITERIA

- season pages work.
- playoff history is easy to follow.
- champion is derived defensibly.
- bracket absence does not crash.
- league-wide playoff records work.
- tests pass.

DOCUMENTATION

Document champion derivation and placement rules.

Create PHASE-13-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 14 task:
Build player profiles scoped to the selected league and reconstruct defensible player ownership / draft history without causing wasteful Sleeper API calls.

Stop.
```

---

# PHASE 14
# League-Specific NFL Player Profiles and Ownership History

## Prompt for Cursor

```text
Execute Phase 14 only.

Do not begin Phase 15.

OBJECTIVE

Make NFL players first-class historical entities inside a selected fantasy league.

The player page must be scoped to a specific Fantasy Stat Nerds league.

EXAMPLE

Justin Jefferson in League A is a different analytical context from Justin Jefferson in League B.

PLAYER PROFILE

Display:
- player name
- position
- NFL team
- current status when available
- current owner in selected league
- seasons observed in selected league

DRAFT HISTORY

Display each time the player was drafted in this league:
- season
- draft
- round
- pick
- selecting manager / roster
- destination roster
- keeper status if provided

Repeat drafting:
- manager who drafted player most often
- number of times drafted
- seasons drafted

OWNERSHIP HISTORY

Sleeper historical ownership cannot always be reconstructed perfectly.

Create evidence tiers.

Tier A: Exact transaction-supported ownership
- source transactions clearly show acquisition / departure.

Tier B: Season roster snapshot observation
- player is visible on manager roster in imported season snapshot.

Tier C: Draft ownership evidence
- manager / roster drafted player.

Do not convert Tier B snapshots into an exact week-by-week ownership claim unless transactions support it.

Display terminology such as:
- Drafted by
- Observed on roster
- Transaction-confirmed acquisition

Avoid:
- "Owned continuously from Week 2 through Week 10" unless source proves it.

PLAYER OWNERSHIP SUMMARY

For selected league:
- managers who have rostered / drafted player
- number of season snapshots on each manager
- number of drafts by each manager
- current owner

MANAGER PROFILE INTEGRATION

Add:
- most frequently drafted players
- players appearing on most of manager's season rosters
- repeat player relationships

API EFFICIENCY

Use the existing request-memoized or short-lived cached Sleeper player catalog.

Do not call the Sleeper full player endpoint on each player page.

Do not add external NFL stat APIs.

TESTS

Test:
- one owner
- multiple managers
- drafted multiple times
- traded player
- snapshot without transaction history
- player not currently rostered
- missing metadata

ACCEPTANCE CRITERIA

- player page is league-specific.
- evidence quality is clear.
- repeat drafting works.
- current ownership works.
- no unnecessary player API calls.
- tests pass.

DOCUMENTATION

Create player ownership methodology document.

Create PHASE-14-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 15 task:
Build draft history and reconstruct future draft-pick movement into eventual selected players where source data supports a complete chain.

Stop.
```

---

# PHASE 15
# Draft History, Repeat Drafting, and Pick Lineage

## Prompt for Cursor

```text
Execute Phase 15 only.

Do not begin Phase 16.

OBJECTIVE

Create historical draft analysis centered on things Fantasy Stat Nerds can prove from Sleeper data.

DRAFT LIST

Display drafts by season.

Support multiple drafts per league season.

DRAFT BOARD

Display:
- round
- pick number
- slot
- player
- position
- selecting user
- destination roster
- keeper flag
- draft type

Create mobile alternative to wide draft board.

MANAGER DRAFT HISTORY

For each manager:
- total draft picks
- drafts participated in
- position distribution
- repeat-drafted players
- most frequently drafted players

PLAYER DRAFT HISTORY

Connect to Phase 14.

FUTURE PICK LINEAGE

Where Sleeper traded-pick data and transactions allow:

Example:
2027 Round 1 originally belonging to Franchise A
-> traded to Franchise B
-> traded to Franchise C
-> used to select Player X

Display:
- original franchise
- transfer history
- final drafting franchise
- selected player

Never fabricate missing links.

If lineage cannot be proven:
- show partial chain
- label unresolved portion

Do not declare trade winners.

Do not attach external player value.

TESTS

Test:
- snake draft
- linear draft
- rookie draft
- multiple drafts
- traded pick
- pick moved multiple times
- incomplete lineage
- pick eventually selected

ACCEPTANCE CRITERIA

- draft history works.
- repeat drafting works.
- pick lineage works where supported.
- unresolved lineage is visible.
- mobile draft experience works.
- tests pass.

DOCUMENTATION

Document lineage algorithm.

Create PHASE-15-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 16 task:
Compare league settings across seasons and present only meaningful changes in a user-readable historical timeline.

Stop.
```

---

# PHASE 16
# League Settings History and Historical Context

## Prompt for Cursor

```text
Execute Phase 16 only.

Do not begin Phase 17.

OBJECTIVE

Turn raw historical Sleeper league settings into a simple, understandable league settings timeline.

Do not dump raw JSON into the main UI.

SETTINGS TO TRACK WHEN AVAILABLE

Examples:
- league size
- playoff team count
- playoff start week
- scoring format
- reception scoring
- passing touchdown value
- roster positions
- bench size
- IR slots
- taxi squad
- waiver format
- FAAB
- trade deadline
- keeper / dynasty-related settings
- draft settings

NORMALIZATION

Create a readable normalized representation.

CHANGE DETECTION

Compare each season with the prior connected season.

Display only meaningful changes.

Example:

2025
- League expanded from 10 to 12 teams
- Playoffs expanded from 4 to 6 teams
- Passing TD changed from 4 to 6 points

Avoid showing dozens of unchanged fields.

DETAIL MODE

Allow interested users to view a more detailed settings table if useful.

Explain unfamiliar settings in plain language.

SCORING CONTEXT

Historical scoring changes may affect cross-season comparisons.

Add a small context indicator where a major scoring-system change occurred.

Do not automatically "normalize" old scores unless a future explicitly approved feature requires it.

ACCEPTANCE CRITERIA

- settings history is readable.
- changes are correctly detected.
- raw JSON is not the primary experience.
- unchanged noise is minimized.
- tests pass.

DOCUMENTATION

Document supported setting mappings.

Create PHASE-16-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 17 task:
Build playoff implications only for league formats where standings, remaining schedule, tiebreak inputs, and playoff structure are reliable enough to produce defensible outputs.

Stop.
```

---

# PHASE 17
# Current-Season Playoff Implications

## Prompt for Cursor

```text
Execute Phase 17 only.

Do not begin Phase 18.

OBJECTIVE

Add a current-season feature Sleeper does not fully provide in historical analytical form:

Playoff qualification implications.

Accuracy is more important than feature coverage.

DO NOT IMPLEMENT GENERIC CLAIMS UNTIL THE LEAGUE FORMAT IS UNDERSTOOD.

REQUIRED PRECONDITIONS

Before calculating implications determine:
- current season
- current completed week
- remaining regular-season weeks
- current records
- playoff team count
- known tiebreak rules available from Sleeper settings
- remaining scheduled opponents when recoverable
- whether league uses unusual divisions or rules

SUPPORTED MODE

If all necessary inputs are defensible:
- calculate playoff possibility ranges.

Potential statuses:
- Clinched
- Eliminated
- Controls Own Path
- Still Alive
- Requires Help

Do not use a status if its definition cannot be mathematically defended.

SCENARIOS

Where computationally feasible:
- enumerate remaining win/loss outcome combinations
- determine min and max possible wins
- identify guaranteed qualification
- identify guaranteed elimination
- identify obvious must-win conditions
- identify key opposing results

Do not attempt combinatorial explosion without pruning.

TIEBREAKERS

If exact tiebreak behavior is unavailable:
- do not claim exact seed outcomes dependent on unknown tiebreak.
- present record-based qualification range.
- label tiebreak-dependent cases.

UI

Display:
- current position
- current record
- games remaining
- qualification state
- possible seed range where defensible
- simplified "What matters this week" explanation

Do not turn the product into a live fantasy host.

TESTS

Use synthetic standings fixtures:
- already clinched
- mathematically eliminated
- one game remaining
- several teams tied
- unknown tiebreak
- unusual playoff size

ACCEPTANCE CRITERIA

- no unsupported certainty.
- current-season implications are understandable.
- unknown tiebreaks are disclosed.
- feature disables gracefully for unsupported league formats.
- tests pass.

DOCUMENTATION

Create detailed playoff implication methodology.

Create PHASE-17-COMPLETION.md.
Update CURRENT_STATUS.md.

First Phase 18 task:
Finalize refresh logic, introduce Cloudflare-native asynchronous work only if needed, and prepare the application for Cloudflare production deployment.

Stop.
```

---

# PHASE 18
# Request Efficiency, Optional Caching, and Cloudflare Production Deployment

## Prompt for Cursor

```text
Execute Phase 18 only.

Do not begin Phase 19.

OBJECTIVE

Make Fantasy Stat Nerds efficient and production-ready on Cloudflare while preserving the deliberately simple architecture:

Sleeper API -> runtime normalization -> calculations -> UI.

THERE IS NO APPLICATION DATABASE.

Do not add D1, Drizzle, Prisma, PostgreSQL, or any persistent league-history store.

Sleeper remains the source of truth.

REQUEST EFFICIENCY

Audit every major route for duplicate Sleeper calls.

Ensure:
- the same endpoint is not fetched repeatedly inside one page flow.
- shared runtime loaders reuse promises / request results.
- endpoint groups request only what the route needs.
- large endpoints such as /players/nfl are not repeatedly downloaded.
- historical season traversal is bounded.
- concurrency is bounded.

OPTIONAL CLOUDFLARE CACHE

Introduce short-lived Cloudflare-native caching only where it materially improves performance.

Good candidates may include:
- NFL player catalog
- completed historical league metadata
- completed draft payloads
- completed matchup payloads
- current league metadata for a brief period

Caching rules:

- cache must expire.
- cache is not authoritative storage.
- Sleeper remains the sole source of truth.
- stale cache may be discarded at any time.
- the application must still work if the cache is empty.
- do not build CRUD or persistence logic around the cache.

CURRENT VS HISTORICAL TTL

If caching is used:

Current season:
- shorter expiration

Completed historical season:
- longer expiration

NFL player catalog:
- relatively long expiration because the payload is large and does not need constant refetching

Keep TTLs centralized and configurable.

WORKERS KV

Do not add KV unless Cloudflare's normal cache primitives cannot cleanly solve a specific need.

If KV is introduced:
- document the exact reason.
- use it only as expiring cache.
- never treat it as historical storage.

CLOUDFLARE QUEUES

Queues are not required by default.

Only add Cloudflare Queues if testing proves that a required Sleeper retrieval/calculation flow cannot reliably complete within the Worker request lifecycle.

If no concrete runtime problem exists:
- do not add Queues.
- document that the direct request architecture remains sufficient.

If Queues are introduced:
- they must only coordinate temporary computation / retrieval work.
- they must not create a persistent shadow database of Sleeper data.

RATE SAFETY

Prevent accidental API abuse.

Add:
- bounded Sleeper request concurrency
- request deduplication
- sane input rate limiting where appropriate
- maximum historical chain length
- maximum defensive week / transaction ranges
- no public "force refresh every endpoint" button

CLOUDFLARE DEPLOYMENT

Finalize:
- Vite build
- Cloudflare Worker API
- static asset deployment
- SPA fallback
- direct navigation to nested React Router routes
- environment configuration
- any cache configuration actually used

SECURITY

Add:
- request validation
- safe security headers
- no stack traces
- no secret leakage
- safe handling of external Sleeper text / image URLs

OBSERVABILITY

Keep logging pragmatic.

Log:
- Sleeper endpoint failures
- response-validation failures
- historical chain warnings
- abnormal request count
- route calculation errors

Do not build enterprise-scale infrastructure.

DEPLOYMENT DOCUMENTS

Create / update:
- /docs/deployment/PRODUCTION_DEPLOYMENT.md
- /docs/deployment/ENVIRONMENT_VARIABLES.md
- /docs/deployment/CACHE_AND_RUNTIME_NOTES.md
- /docs/deployment/ROLLBACK.md

ACCEPTANCE CRITERIA

- app deploys to Cloudflare.
- no database exists.
- no database migration step exists.
- nested SPA routes work.
- duplicate Sleeper calls are minimized.
- optional caches expire.
- the application remains functional with an empty cache.
- Sleeper remains source of truth.
- production build passes.
- tests pass.

MANDATORY DOCUMENTATION

Create:
/docs/phases/PHASE-18-COMPLETION.md

Update:
/docs/CURRENT_STATUS.md

First task for Phase 19:
Perform the complete release audit with special attention to API request volume, runtime calculation accuracy, mobile behavior, and Cloudflare production behavior.

Stop.
```

---

# PHASE 19
# Full QA, Performance, Accessibility, and MVP Release Audit

## Prompt for Cursor

```text
Execute Phase 19 only.

Do not begin optional Phase 20.

OBJECTIVE

Audit the complete Fantasy Stat Nerds browser MVP against the project requirements and resolve release-blocking defects.

READ ALL PROJECT DOCUMENTATION FIRST.

REQUIREMENTS TRACEABILITY

Create:
/docs/RELEASE_CHECKLIST.md

For every feature mark:
- Complete
- Complete with limitation
- Deferred intentionally
- Blocked

CORE FLOW TESTING

Test:
1. open home
2. enter Sleeper username
3. view Sleeper user profile
4. view current leagues
5. view cross-league player portfolio
6. select league
7. view league overview
8. view current leaguemates
9. view former leaguemates
10. open manager
11. inspect season history
12. inspect current roster
13. compare two managers
14. view overall H2H
15. view playoff H2H
16. inspect rivalry classification
17. inspect playoff history
18. open historical season
19. open matchup
20. open league-specific player
21. inspect ownership / draft history
22. inspect draft
23. inspect pick lineage
24. inspect settings history
25. inspect playoff implications when supported

DATA CASES

Test:
- one-season league
- long dynasty league
- changed owner
- current manager
- former manager
- missing owner
- tied matchup
- missing bracket
- changed league size
- incomplete current season
- missing transaction history
- broken historical chain

ANALYTICS RECONCILIATION

Hand-check:
- manager record
- playoff record
- H2H
- playoff H2H
- rivalry classification
- championships
- year-by-year finish
- player share count
- repeated drafting
- player ownership evidence
- pick lineage
- playoff implications fixture

RESPONSIVE AUDIT

Test:
- 360px
- 390px
- 768px
- 1024px
- 1440px

Fix:
- overflow
- unreadable tables
- tiny controls
- broken navigation
- clipped cards
- poor chart layouts

ACCESSIBILITY

Audit:
- keyboard navigation
- focus
- labels
- contrast
- dialogs
- tables
- chart alternatives
- reduced motion where relevant

PERFORMANCE

Audit:
- duplicate Sleeper calls
- large player payload handling
- Sleeper request efficiency
- N+1 query patterns
- unnecessary client requests
- bundle size
- expensive page calculations
- long lists

Move expensive deterministic analytics out of render loops.

CLOUDFLARE PRODUCTION TEST

Verify:
- deployment
- Worker API
- direct nested route navigation
- error logging
- refresh path
- no committed secrets

CLEANUP

Remove:
- fixture-only production routes
- dead mock components
- debug logging
- hardcoded test league IDs
- obsolete TODOs

KNOWN LIMITATIONS

Create:
/docs/KNOWN_LIMITATIONS.md

Be explicit.

FINAL OPERATIONS DOCUMENT

Create:
/docs/OPERATIONS_RUNBOOK.md

Include:
- deploy
- inspect errors
- force development reimport
- recover failed import
- roll back
- update environment variables

ACCEPTANCE CRITERIA

- core user flows work.
- no release-blocking analytics defect remains.
- mobile works.
- Cloudflare deployment works.
- production build passes.
- tests pass.
- documentation is complete.
- app is ready for browser MVP use.

MANDATORY DOCUMENTATION

Create:
PHASE-19-COMPLETION.md

Update CURRENT_STATUS.md to:
Browser MVP Ready

Do not automatically begin Phase 20.

Stop.
```

---

# PHASE 20
# OPTIONAL POST-MVP
# Power Rankings and Awards

## Prompt for Cursor

```text
Execute Phase 20 only if the owner explicitly chooses to build it after the core product has proven accurate.

OBJECTIVE

Add secondary rankings and awards only after Fantasy Stat Nerds' historical calculations are trusted.

POWER RANKINGS

Do not use opaque AI opinion.

Possible inputs:
- current record
- recent performance
- points
- all-play
- expected wins
- opponent strength
- playoff history only if intentionally weighted

Every component must be visible.

Ranking formula must be documented.

The ranking must never be presented as an official Sleeper ranking.

AWARDS

Potential objective awards:
- Most Championships
- Best Eligible Playoff Record
- Scoring Leader
- Highest Score in a Loss
- Lowest Score in a Win
- Closest Rivalry
- Most Repeat-Drafted Player Relationship

Do not make awards a primary navigation focus.

Do not use insulting or inflammatory default labels.

TESTS

Every ranking component and award must use hand-calculated fixtures.

ACCEPTANCE CRITERIA

- rankings are transparent.
- formulas are documented.
- no black-box claim.
- awards remain secondary.
- tests pass.

DOCUMENTATION

Create PHASE-20-COMPLETION.md.
Update CURRENT_STATUS.md.

Stop.
```

---

# 8. Definition of Done for the Initial Browser MVP

Fantasy Stat Nerds is ready for its initial browser release when:

- It is built with React + Vite + TypeScript.
- It uses Tailwind CSS.
- It is hosted on Cloudflare.
- Its API runs through Cloudflare Workers where server-side routing/proxying is useful.
- It has no application database.
- Sleeper remains the sole source of truth.
- A user can enter a Sleeper username.
- Their Sleeper profile loads.
- Their relevant NFL leagues load.
- Their current cross-league player portfolio loads.
- A league can be selected.
- Historical connected Sleeper seasons are retrieved and assembled at runtime.
- Current managers are identified.
- Former managers are preserved.
- Ownership replacements do not merge manager statistics.
- League overview works.
- Manager profiles work.
- Current rosters work.
- season-by-season finishes work.
- overall H2H works.
- playoff H2H works.
- rivalry qualification works.
- playoff history works.
- historical season pages work.
- matchup detail works.
- league-specific player profiles work.
- repeated player drafting works.
- historical player roster evidence works.
- draft history works.
- future-pick lineage works where source data supports it.
- settings history works.
- current-season playoff implications fail safely when exact calculation is not supported.
- mobile layouts work.
- Sleeper API usage is controlled and duplicate requests are minimized.
- Cloudflare deployment works.
- tests pass.
- every phase has a completion document.
- CURRENT_STATUS.md accurately represents the project.

---

# 9. Final Instruction to Cursor

When given a phase from this file:

1. Read the required existing documentation.
2. Inspect the repository.
3. Execute only the assigned phase.
4. Preserve working behavior.
5. Test the work.
6. Update documentation.
7. Create the phase completion document.
8. State exactly what the next phase should begin with.
9. Stop.

Do not implement future phases early.
Do not silently change the architecture.
Do not replace React + Vite.
Do not replace Tailwind CSS.
Do not move hosting away from Cloudflare.
Do not add an application database.
Do not persist Sleeper league history.
Sleeper must remain the source of truth.
Do not add authentication unless the owner explicitly changes the product.
