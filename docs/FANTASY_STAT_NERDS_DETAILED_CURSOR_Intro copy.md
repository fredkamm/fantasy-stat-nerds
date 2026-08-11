# Fantasy Stat Nerds
## Detailed Cursor Build Plan
### React + Vite + TypeScript + Tailwind CSS + Cloudflare

**Project name:** Fantasy Stat Nerds  
**Repository / internal slug:** `fantasy-stat-nerds`  
**Primary platform:** Responsive browser application  
**Initial fantasy platform:** Sleeper  
**Initial sport:** NFL fantasy football  
**Authentication:** None  
**Hosting:** Cloudflare  
**Frontend:** React + Vite + TypeScript  
**Styling:** Tailwind CSS with centralized CSS custom properties / design tokens  
**Backend/API runtime:** Cloudflare Workers  
**Caching:** Optional short-lived Cloudflare-native caching only where it materially reduces duplicate Sleeper API calls  
**Background jobs:** Not required for the core app. Only introduce Cloudflare Queues later if a specific runtime limitation proves they are necessary.  
**Initial data source:** Official Sleeper public API  
**Product philosophy:** Read-only. Fantasy Stat Nerds analyzes and presents Sleeper data. It does not modify Sleeper leagues.

---

# 1. How This File Must Be Used

This file contains the complete phased build plan, but **Cursor must never be asked to implement the entire file at once**.

The owner will manually give Cursor **one phase at a time**.

For example:

1. Give Cursor Phase 00 only.
2. Let Cursor finish Phase 00.
3. Review the application and documentation.
4. Give Cursor Phase 01 only.
5. Continue in order.

Each phase is intentionally detailed enough to be copied into Cursor as a standalone implementation prompt.

Cursor must not jump ahead into later phases just because future work appears obvious.

At the beginning of every phase after Phase 00, Cursor must first read the repository documentation created by earlier phases.

At minimum it must read:

```text
/docs/PROJECT_CONTEXT.md
/docs/CURRENT_STATUS.md
/docs/phases/PHASE-XX-COMPLETION.md
```

where `XX` is the immediately previous phase.

If additional architecture, API, analytics, deployment, or runtime-data documentation exists and is relevant to the assigned phase, Cursor must read those documents before changing code.

---

# 2. Mandatory Documentation Rule

The `/docs` folder is not optional.

Phase 00 must create the documentation structure.

Every phase must update it.

Required structure:

```text
/docs
  /analytics
  /api
  /architecture
  /decisions
  /deployment
  /future
  /phases
  /testing

  PROJECT_CONTEXT.md
  CURRENT_STATUS.md
```

Every phase must create:

```text
/docs/phases/PHASE-XX-COMPLETION.md
```

That file must explain:

```markdown
# Phase XX Completion

## Status
- Phase:
- Result:
- Date:

## Objective
What this phase was intended to accomplish.

## What Was Implemented
A concrete summary of the completed work.

## How It Was Implemented
Explain the architecture, data flow, important logic, and implementation decisions.

## Files Created
List meaningful files created and why they exist.

## Files Modified
List meaningful files changed and why.

## Data / Runtime Model Changes
List meaningful runtime TypeScript models, normalization rules, caching behavior, or source-data handling changes.

## Sleeper API Usage
List Sleeper endpoints introduced or changed.

## Cloudflare Changes
List Worker bindings, cache behavior, KV usage if any, Queue usage if any, Wrangler changes, deployment changes, or other Cloudflare-specific work.

## Analytics / Business Logic
Document formulas, assumptions, exclusions, and data-quality behavior introduced in this phase.

## Tests Added
List unit, integration, component, and browser tests.

## Commands Run
List format, lint, typecheck, tests, build, deployment-related, and other important commands with results.

## Manual Verification
Exact steps the owner can follow to verify that the phase works.

## Known Limitations
Real limitations that remain.

## Deferred Work
Anything intentionally left for a future phase.

## Risks
Technical, API, performance, UX, or data-quality risks.

## What Comes Next
Explain what the next phase is supposed to accomplish.

## First Task For The Next Phase
State the exact first implementation task Cursor should perform when the next phase begins.

## Handoff Notes
Anything another Cursor session needs to know before touching the project.
```

Cursor must also update:

```text
/docs/CURRENT_STATUS.md
```

after every phase.

`CURRENT_STATUS.md` must always contain:

- Current phase
- Last completed phase
- Next phase
- Current working features
- Current known limitations
- Current Cloudflare infrastructure state
- Current Sleeper endpoints implemented
- Active risks
- Any unresolved decisions
- Exact first task for the next phase

A phase is not complete until its completion document and `CURRENT_STATUS.md` are updated.

---

# 3. Product Definition

Fantasy Stat Nerds is a public, accountless fantasy football statistics companion for Sleeper.

The site exists to expose historical, cross-league, player ownership, head-to-head, playoff, and manager statistics that Sleeper either does not currently expose or does not present in a useful historical format.

It is **not** intended to duplicate Sleeper's normal fantasy league interface.

It should avoid spending large amounts of development effort rebuilding features that Sleeper already handles well.

The product should instead answer questions such as:

- What leagues is this Sleeper user currently in?
- What players does this Sleeper user own across all of their current leagues?
- How many shares of a player does this user own?
- What is one manager's all-time record against another manager?
- What is their playoff head-to-head record?
- Who has the best playoff record in the league?
- Which managers are true rivals rather than simply frequent opponents?
- How has a manager finished each season?
- Who has won the most championships?
- Which current and former managers have participated in the league?
- What is a franchise's ownership history?
- What players has a manager repeatedly drafted?
- How often has a manager rostered a specific player?
- Who has owned a specific NFL player throughout this league's history?
- Which draft picks changed hands before eventually becoming a player?
- How have league settings changed over time?
- What playoff outcomes or qualification paths are still possible during the current season?
- What historical statistics can Sleeper provide but does not surface clearly?

The product should feel like a fantasy football statistics reference and historical record book built for people who enjoy digging into league history.

---

# 4. Locked Product Decisions

Unless the owner explicitly changes them later, these are binding.

## 4.1 User experience

- No accounts.
- No login.
- No OAuth.
- No Sleeper account linking.
- No saved dashboard requiring authentication.
- No commissioner controls.
- No user-created league edits.
- No ability to modify Sleeper data.
- No manual correction system.
- No private data entry.
- The user enters a Sleeper username.
- The application retrieves publicly available Sleeper information.
- The user chooses a league.
- League-specific statistics are then displayed.
- Public URLs may be used for league, manager, player, matchup, season, and rivalry views.

## 4.2 Scope

Initial release:

- Sleeper only.
- NFL fantasy football only.
- Browser application only.
- Responsive desktop, tablet, and mobile.
- Read-only.
- Publicly accessible data.
- Historical analysis where Sleeper data allows it.

Future possibilities, not initial priorities:

- ESPN
- Yahoo
- other fantasy platforms
- other sports
- mobile app
- power rankings
- expanded awards
- deeper predictive analytics

## 4.3 Product priorities

Highest priority:

1. Sleeper username discovery.
2. Sleeper profile and league list.
3. User player portfolio across current leagues.
4. League overview.
5. Current and former league members.
6. Manager profiles.
7. Current rosters.
8. Career head-to-head.
9. Playoff head-to-head.
10. League-wide playoff records.
11. Rivalry detection.
12. Season-by-season finishes.
13. Player history inside the selected league.
14. Draft history and repeated player drafting.
15. Historical player ownership where defensibly reconstructable.
16. Draft-pick lineage where possible.
17. Clear historical league settings.
18. Playoff implications when calculations are trustworthy.

Lower priority:

- Awards.
- Power rankings.
- social-card generation.
- extensive transaction analysis.
- generic trade winner analysis.
- Discord integration.
- internal site-wide search.
- Hall of Fame systems.

---

# 5. Required Technical Architecture

Cursor must not substitute another framework without explicit owner approval.

## 5.1 Frontend

Required:

- React
- Vite
- TypeScript
- React Router
- Tailwind CSS
- accessible reusable UI primitives
- Lucide or another lightweight icon package if needed

Do not use:

- Next.js
- Create React App
- Angular
- Vue
- Svelte
- server-rendering frameworks unless owner explicitly changes architecture

## 5.2 TypeScript

Use strict TypeScript.

Rules:

- Avoid `any`.
- Validate external API data at runtime.
- Keep API response types separate from normalized domain models.
- Keep data parsing outside visual components.
- Keep calculations in pure TypeScript functions where practical.
- Do not embed major business logic inside React components.

## 5.3 No application database

Fantasy Stat Nerds does not maintain its own copy of Sleeper league data.

There is no application database in the core architecture.

Do not use:
- Cloudflare D1
- Drizzle
- SQLite persistence
- database migrations
- persistent repository layers

Sleeper is the sole source of truth.

The application workflow is:

```text
User selects / requests data
        |
        v
Fantasy Stat Nerds requests Sleeper API
        |
        v
Validate response
        |
        v
Normalize into TypeScript runtime models
        |
        v
Calculate statistics in memory
        |
        v
Display results
```

Short-lived Cloudflare caching is allowed only to reduce duplicate API traffic. Cached data must expire and must never become an authoritative historical store.

## 5.4 CSS

Tailwind CSS is the primary styling system.

Use:

- Tailwind utility classes for component styling.
- Centralized CSS custom properties for reusable design tokens.
- A small global stylesheet for:
  - base document behavior
  - theme variables
  - typography defaults
  - focus treatment
  - body background
  - reusable root-level tokens
- responsive Tailwind breakpoints.
- reusable variants for repeated UI patterns.

Do not:

- scatter large standalone CSS files throughout the application.
- introduce CSS-in-JS.
- introduce Sass unless a concrete technical need emerges.
- hardcode the same color or spacing values repeatedly.
- build desktop-only layouts and attempt to shrink them later.

Create something similar to:

```text
/src/styles
  globals.css
```

with CSS variables such as:

```css
:root {
  --background: ...;
  --surface: ...;
  --surface-elevated: ...;
  --text-primary: ...;
  --text-secondary: ...;
  --border: ...;
  --accent: ...;
  --success: ...;
  --warning: ...;
  --danger: ...;
}
```

Exact visual values are not locked by this build plan.

## 5.5 Cloudflare

Cloudflare is the production hosting platform.

Design the project for Cloudflare from the beginning.

Preferred production architecture:

```text
Browser
   |
   v
React + Vite application
   |
   | /api/*
   v
Cloudflare Worker API
   |
   +--> Sleeper API
   |
   +--> Optional short-lived Cloudflare cache when useful
```

Use the Cloudflare-supported Vite / Workers integration available at implementation time.

Do not introduce a separate traditional Node server unless a documented technical requirement makes it unavoidable.

## 5.6 Request and calculation strategy

Fetch only the Sleeper data needed for the current route or calculation. Normalize responses into runtime TypeScript models and calculate statistics in memory. Do not create a persistence layer.

## 5.7 Caching

Do not prematurely build a complicated distributed cache.

Initial priorities:

1. Avoid unnecessary Sleeper calls.
2. Deduplicate identical requests within the same page / calculation flow.
3. Normalize and calculate data in memory.
4. Use short-lived Cloudflare cache APIs only where they clearly reduce repeated API traffic.
5. Keep Sleeper as the sole source of truth.

KV is not part of the default architecture. Introduce it only if a specific cache problem cannot be solved cleanly with normal Cloudflare cache primitives.

## 5.8 Background work

Do not require Cloudflare Queues in the first infrastructure phase unless imports prove too long for a request lifecycle.

The architecture must allow Queues to be introduced later for:

- initial multi-season imports
- refresh jobs
- player catalog updates
- analytics regeneration

Do not introduce Redis or BullMQ.

---

# 6. Data Integrity Principles

These rules apply throughout the project.

## 6.1 Stable identity

A Sleeper user must be identified using Sleeper's stable `user_id`.

Never treat these as permanent identity keys:

- username
- display name
- team name
- roster ID

Usernames and display names can change.

## 6.2 Manager and franchise are different

A manager is a person / Sleeper user.

A franchise is a runtime historical concept representing the logical team slot that can continue across seasons.

Example:

- Manager A owns roster 4 from 2022 through 2024.
- Manager B takes over roster 4 in 2025.

Manager A's statistics stop after 2024.

Manager B's statistics begin in 2025.

The franchise may continue through all four seasons if continuity is sufficiently reliable.

Never merge Manager A and Manager B.

## 6.3 Do not invent data

When source data is insufficient:

- display unavailable.
- record a data-quality limitation.
- do not convert missing data into zero.
- do not infer an exact result from weak evidence.
- do not silently remove incomplete records in a way that changes interpretation.

## 6.4 Preserve raw source information

Where practical, preserve raw Sleeper JSON for major imported entities.

This supports:

- debugging
- schema changes
- future analytics
- reprocessing
- verification
