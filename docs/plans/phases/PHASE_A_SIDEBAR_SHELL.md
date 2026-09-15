# Phase A — Sidebar shell (UI only)

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Master plan; P0 hygiene already on main  
**Wireframes:** `/workspace/fsn-audit/active/shell/`  
**Handoff:** `/workspace/fsn-audit/active/pro/PREMIUM_SHELL_NAV_HANDOFF.md`

---

## End goal reminder

This phase is step 1 toward accounts + Pro. We only change the **chrome** (navigation shell) so later auth/Tools have a home. We do **not** implement login, D1, Stripe, or feature paywalls for real yet.

---

## Phase goal

Replace the current top-nav / league-nav pattern with Design's **sidebar shell** so:

- Desktop/tablet: persistent left sidebar  
- Mobile: hamburger + drawer (same IA)  
- Signed-out visual state matches locked mocks  
- In-league and Tools **context blocks** exist in the IA (Tools subnav can show SOON items)  
- All **currently public** routes still work (no regressions)

---

## Prerequisites

- Read: master plan, this file, `PREMIUM_SHELL_NAV_HANDOFF.md`
- Open wireframes:
  - `fsn-signed-out-home-desktop.png` / `fsn-signed-out-home-mobile.png`
  - `fsn-signed-out-tools.png`
  - `fsn-sidebar-desktop-v2.png` / `fsn-sidebar-mobile-v2.png` / `fsn-sidebar-tools-v2.png`
- Skim current `AppShell` / layout / `LeagueNav` in `src/components/layout/` (or equivalent) — adapt, don't invent a second shell.

---

## In scope (detailed)

### 1. App shell structure

- Introduce a layout with:
  - **Sidebar rail** (desktop) / **drawer** (mobile)
  - **Main content** region with page title bar as in mocks (menu + title on mobile)
- Brand row: teal mark + "Fantasy Stat Nerds"
- Primary nav:
  - **Home** (active on home/search flows)
  - **Tools**
  - **My leagues** — for signed-out: dashed placeholder text per mocks ("appears after search or sign-in"), **not** a fake list
- Footer card signed-out:
  - "Not signed in"
  - Copy: history free / Pro needs account (match mock wording closely)
  - **Sign in** button — may navigate to a placeholder `/sign-in` or `/account` route that says "Coming in Phase B" **or** a minimal static screen; do **not** implement magic link yet

### 2. Context regions

**Inside a league** (when route is under `/leagues/:id/...` or current league routes):

- Middle sidebar block: league card (name + format/teams if already available from existing loaders) + links:
  - Overview, Leaguemates, H2H, Playoffs, Drafts, Seasons
- Wire links to **existing** routes (do not rename product URLs unless required)
- Active state for current tab

**Inside Tools** (`/tools` or `/tools/*`):

- Hide league block
- Show Tools subnav: Lineup, Injuries, Scores, Gameday, Waivers
- Non-Lineup items: **SOON** label; clicking can no-op or show "Coming soon"
- Lineup can route to a placeholder page "Pro tool — Phase E" for now
- Signed-out Tools main panel: match `fsn-signed-out-tools.png` (PRO badge, Sign in CTA, Back to Home, gated list)

### 3. Home main content

- Keep existing username search behavior and free history entry
- Visual alignment with signed-out home mock (title, subtitle, search, disclaimer)
- Do not remove free search

### 4. Responsive behavior

- Breakpoint: persistent sidebar on wide; drawer on small
- Drawer overlays content with dimmed backdrop
- Focus/escape to close drawer (basic a11y)

### 5. Remove / retire old chrome carefully

- Stop using top `LeagueNav` dropdown as primary IA once sidebar league links work
- Avoid leaving duplicate competing navs visible
- Keep skip-link / focus treatment per project rules

---

## Out of scope (do NOT do)

- D1, migrations, auth, sessions, cookies
- Stripe, webhooks, pricing
- Real entitlement checks (UI may *look* gated; APIs stay as today)
- Porting Lineup CLI
- Changing analytics math
- Feature-gating H2H/Playoffs/Drafts/manager for real (Phase C)
- Perf/cache ADR work
- Large unrelated refactors

---

## Implementation notes for Cursor

- Prefer extending existing layout components over a greenfield design system.
- Reuse existing design tokens / Tailwind theme (`globals.css`, `@theme`).
- Match dark theme + teal accents from mocks; don't invent a new palette.
- Keep files modular (shell, sidebar, nav items, mobile drawer) — avoid a 1k-line layout file.
- Update `docs/CURRENT_STATUS.md` when phase completes (short note: Phase A sidebar shell landed).

---

## Acceptance criteria

- [ ] Desktop signed-out home matches locked IA (sidebar + search)
- [ ] Mobile drawer works for signed-out home
- [ ] Signed-out Tools page matches gate layout (visual)
- [ ] Inside a league, sidebar shows league subnav and navigates to existing pages
- [ ] Tools subnav shows SOON labels for non-Lineup tools
- [ ] Public history flows still load (smoke: search → leagues → overview)
- [ ] `npm run lint`, `typecheck`, `test:unit` pass
- [ ] No auth/D1/Stripe code introduced

---

## Verification

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run dev
```

Manual: resize to mobile; open drawer; visit Tools; open a league and click Overview / Leaguemates / Seasons.

---

## Done / handoff to Phase B

Phase A is done when shell is merged and public browsing still works.  
Phase B adds real Sign in (magic link), D1, and linked Sleeper — replace placeholder Sign in and My leagues placeholder with real data.
