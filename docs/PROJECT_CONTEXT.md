# Fantasy Stat Nerds — Project Context

This document is the permanent product and technical context for Fantasy Stat Nerds. Future Cursor sessions must treat it as authoritative when the full build plan is not available. Work proceeds **one phase at a time**; do not jump ahead.

---

## Product name

**Fantasy Stat Nerds**  
Repository / internal slug: `fantasy-stat-nerds`

## Product purpose

Fantasy Stat Nerds is a public, accountless fantasy football statistics companion for Sleeper. It exposes historical, cross-league, player ownership, head-to-head, playoff, and manager statistics that Sleeper either does not currently expose or does not present in a useful historical format.

It is a statistics reference and historical record book for people who dig into league history. It is **not** a duplicate of Sleeper’s normal fantasy league interface.

## Target user

Fantasy football managers (especially dynasty / long-running leagues) who want deeper historical and cross-season analytics than Sleeper’s UI provides, without creating an account on this site.

## Accountless behavior

- No accounts, login, OAuth, or Sleeper account linking
- No saved authenticated dashboards
- No commissioner controls, user-created league edits, or ability to modify Sleeper data
- No manual correction system or private data entry
- The user enters a Sleeper username; the app retrieves publicly available Sleeper information
- The user chooses a league; league-specific statistics are then displayed
- Public URLs may be used for league, manager, player, matchup, season, and rivalry views

## Sleeper NFL scope

- **Initial fantasy platform:** Sleeper only
- **Initial sport:** NFL fantasy football only
- **Primary platform:** Responsive browser application (desktop, tablet, mobile)
- Future provider/sport expansion should remain architecturally possible but is not an initial priority

## Read-only behavior

Sleeper is the sole source of truth. Fantasy Stat Nerds analyzes and presents Sleeper data. It does **not** modify Sleeper leagues or store an authoritative copy of league history in an application database.

## Username-first entry flow

1. Home page begins with Sleeper username entry
2. Application retrieves public Sleeper user and league information
3. User selects a league
4. League-specific (and relevant cross-league) statistics are displayed

## Priority features

Highest priority:

1. Sleeper username discovery
2. Sleeper profile and league list
3. User player portfolio across current leagues
4. League overview
5. Current and former league members
6. Manager profiles
7. Current rosters
8. Career head-to-head
9. Playoff head-to-head
10. League-wide playoff records
11. Rivalry detection
12. Season-by-season finishes
13. Player history inside the selected league
14. Draft history and repeated player drafting
15. Historical player ownership where defensibly reconstructable
16. Draft-pick lineage where possible
17. Clear historical league settings
18. Playoff implications when calculations are trustworthy

## Non-priority features (defer)

- Awards
- Power rankings
- Social-card generation
- Extensive transaction analysis
- Generic trade winner analysis
- Discord integration
- Internal site-wide search
- Hall of Fame systems
- ESPN / Yahoo / other platforms
- Other sports
- Native mobile app

Do not spend early development time recreating basic Sleeper features unless needed to support the priority analytics above.

---

## Locked technology

### Frontend

- **React**
- **Vite**
- **TypeScript** (strict mode)
- **React Router**
- Accessible reusable UI primitives
- Lucide or another lightweight icon package if needed

Do **not** use Next.js, Create React App, Angular, Vue, Svelte, or other server-rendering frameworks unless the owner explicitly changes architecture.

### TypeScript rules

- Avoid `any`
- Validate external API data at runtime
- Keep API response types separate from normalized domain models
- Keep data parsing outside visual components
- Keep calculations in pure TypeScript functions where practical
- Do not embed major business logic inside React components

### Codebase organization (owner rule)

Keep the codebase **clean, modular, and professionally laid out**.

- Prefer a clear directory structure by responsibility (UI, routes, API/Worker, Sleeper client, normalization, analytics, shared types, styles, tests)
- **Do not grow files into “miles of lines.”** Split by concern when a module becomes hard to scan or mixes unrelated responsibilities
- One primary job per file/module where practical (e.g. one page component, one analytic function family, one API route handler group)
- Colocate tightly related code; avoid dumping unrelated helpers into giant `utils.ts` / `helpers.ts` catch-alls
- Names and folders should make ownership obvious to a new Cursor session without archaeology
- Refactor toward smaller modules as features land—do not wait until files are unmaintainable

### CSS / styling

- **Tailwind CSS** as the primary styling system
- Centralized CSS custom properties / design tokens
- Small global stylesheet (e.g. `/src/styles/globals.css`) for base document behavior, theme variables, typography defaults, focus treatment, body background, and root-level tokens
- Responsive Tailwind breakpoints
- No CSS-in-JS
- No Sass unless a later documented technical need exists
- Do not scatter large standalone CSS files or hardcode the same color/spacing values repeatedly
- When referencing **color** design tokens from Tailwind utilities, use Tailwind v4 shorthand such as `bg-(--surface)` / `text-(--text-primary)` — avoid `bg-[color:var(--surface)]` (lint noise)
- When referencing **theme-mapped** tokens (radius, spacing, shadow, max-width registered in `@theme`), prefer canonical utilities (`rounded-md`, `min-h-touch`, `shadow-soft`, `max-w-content`) over `rounded-(--radius-md)` / `min-h-(--touch-min)`
- Avoid redundant `no-underline` on links when base CSS already removes link underlines

### Hosting and API

- **Cloudflare** for production hosting
- **Cloudflare Workers** for the `/api/*` backend
- Browser → React + Vite app → Worker API → Sleeper API (+ optional short-lived Cloudflare cache)
- Use the Cloudflare-supported Vite / Workers integration available at implementation time
- Do not introduce a traditional long-running Node server unless a documented technical requirement makes it unavoidable

### No application database

There is **no** application database in the core architecture.

Do **not** use Cloudflare D1, Drizzle, SQLite persistence, database migrations, or persistent repository layers for Sleeper league data.

Workflow:

```text
User selects / requests data
        → Fantasy Stat Nerds requests Sleeper API
        → Validate response
        → Normalize into TypeScript runtime models
        → Calculate statistics in memory
        → Display results
```

### Caching

- Short-lived Cloudflare-native caching may reduce duplicate Sleeper requests
- Cached values must expire and must never become a second source of truth
- Prefer request deduplication and fetching only what the current route needs
- KV is not part of the default architecture; introduce only if Cache API primitives are insufficient

### Background jobs

- None required for the core architecture
- Cloudflare Queues may be introduced later only if a concrete Worker runtime limitation requires asynchronous work
- Do not use Redis or BullMQ

---

## Sleeper as sole source of truth

All league, roster, matchup, draft, and user data originates from the official Sleeper public API. Fantasy Stat Nerds does not maintain its own authoritative historical store.

## Manager versus franchise

- A **manager** is a person / Sleeper user (stable identity: Sleeper `user_id`)
- A **franchise** is a runtime historical concept: the logical team slot that can continue across seasons even when managers change
- Never merge statistics of different managers who occupied the same franchise/roster slot in different seasons
- Never treat username, display name, team name, or roster ID as permanent identity keys

## Data-integrity rules

1. **Stable identity:** Identify Sleeper users by `user_id`
2. **Manager ≠ franchise:** Keep person stats and franchise continuity separate
3. **Do not invent data:** When source data is insufficient, display unavailable, record a data-quality limitation, do not convert missing to zero, do not infer exact results from weak evidence, and do not silently drop incomplete records in a way that changes interpretation
4. **Preserve raw source information:** Where practical, preserve raw Sleeper JSON for major imported entities (debugging, schema changes, reprocessing, verification)

## Future multi-provider possibility

Architecture should keep provider-specific access behind clear boundaries so ESPN, Yahoo, or other platforms could be added later. Initial implementation is Sleeper-only; do not build multi-provider features prematurely.

## Phase workflow (Cursor)

- The owner provides **one phase at a time**
- Do not implement the entire build plan in one session
- Do not jump ahead into later phases
- After Phase 00, every phase must first read at minimum:
  - `/docs/PROJECT_CONTEXT.md`
  - `/docs/CURRENT_STATUS.md`
  - `/docs/phases/PHASE-XX-COMPLETION.md` (immediately previous phase)
- Every phase must produce `/docs/phases/PHASE-XX-COMPLETION.md` and update `/docs/CURRENT_STATUS.md`
- A phase is not complete until those documents are updated
