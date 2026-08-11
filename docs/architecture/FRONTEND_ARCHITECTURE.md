# Frontend Architecture

## Stack (locked)

- React
- Vite
- TypeScript (strict)
- React Router
- Tailwind CSS v4 via `@tailwindcss/vite` + CSS custom properties (design tokens)
- Lucide icons
- Accessible reusable UI primitives under `src/components/ui`

## Responsibilities

The frontend:

- Presents the username-first entry flow and subsequent league/manager/player views
- Calls Fantasy Stat Nerds `/api/*` endpoints (not Sleeper directly from the browser in production architecture)
- Renders loading, empty, error, stale, and data-quality states honestly
- Contains presentation logic only; major business/analytics logic lives in pure TypeScript modules (shared or Worker-adjacent as phases define)

## Current structure (Phase 02)

```text
/src
  /app                 # App root + router
  /components
    /ui                # design system primitives
    /layout            # site + league shells
  /pages
    /home
    /user
    /league
    /technical
  /fixtures            # mock data only (until Sleeper client)
  /lib
  /styles
    globals.css
/shared
/worker
/e2e
```

## Organization rules

- Keep directories and files professionally organized by responsibility
- Avoid oversized files; split pages, hooks, and presentational pieces before they become hard to navigate
- Prefer many focused modules over a few mega-files

## Styling rules

- Prefer Tailwind utilities
- Put reusable theme values in CSS variables on `:root` in `src/styles/globals.css`
- One small global stylesheet for document base behavior
- Responsive from the start (mobile, tablet, desktop)
- No CSS-in-JS; no Sass unless later justified in an ADR
- **Tailwind v4 token utilities:**
  - Colors from `:root` → `bg-(--surface)`, `text-(--text-primary)`, `border-(--border)` (not `bg-[color:var(--surface)]`)
  - Theme-mapped tokens in `@theme` (radius/spacing/shadow/container) → canonical utilities like `rounded-md`, `min-h-touch`, `shadow-soft`, `max-w-content` (not `rounded-(--radius-md)` / `min-h-(--touch-min)`)
  - Prefer base CSS for link underline reset; avoid redundant `no-underline` on every link
- Aim for ~44px minimum interactive targets (`min-h-touch`); do not rely on hover alone; do not use color as the only meaning indicator

## Routing (Phase 02 mock map)

| Path | Page |
|---|---|
| `/` | Home (username-first) |
| `/users/:username` | User profile (mock) |
| `/leagues/:leagueId` | League overview |
| `/leagues/:leagueId/members` | Members |
| `/leagues/:leagueId/managers/:managerId` | Manager profile |
| `/leagues/:leagueId/h2h` | Head-to-head |
| `/leagues/:leagueId/seasons/:season` | Season |
| `/leagues/:leagueId/players/:playerId` | Player profile |
| `/leagues/:leagueId/draft` | Draft |
| `/leagues/:leagueId/settings-history` | Settings history |
| `/technical-status` | Worker health |

## Non-goals for the frontend

- Server-side rendering frameworks
- Embedding Sleeper mutation flows
- Authentication UI
- Large scattered CSS file trees
