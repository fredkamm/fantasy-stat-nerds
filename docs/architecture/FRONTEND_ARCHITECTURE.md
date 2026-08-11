# Frontend Architecture

## Stack (locked)

- React
- Vite
- TypeScript (strict)
- React Router
- Tailwind CSS v4 via `@tailwindcss/vite` + CSS custom properties (design tokens)
- Accessible reusable UI primitives (later phases)
- Optional lightweight icons (e.g. Lucide) when needed

## Responsibilities

The frontend:

- Presents the username-first entry flow and subsequent league/manager/player views (product UI in later phases)
- Calls Fantasy Stat Nerds `/api/*` endpoints (not Sleeper directly from the browser in production architecture)
- Renders loading, empty, error, and data-quality states honestly
- Contains presentation logic only; major business/analytics logic lives in pure TypeScript modules (shared or Worker-adjacent as phases define)

## Current structure (Phase 01)

```text
/src
  /app            # App root + router
  /components     # reusable UI (layout shell today)
  /pages          # route-level pages (technical shell only)
  /lib            # small named modules (api client, public env)
  /styles
    globals.css   # Tailwind import + tokens + base
  /test           # Vitest setup
/shared           # types shared by client + Worker
/worker           # Cloudflare Worker API
/e2e              # Playwright smoke tests
```

## Organization rules

- Keep directories and files professionally organized by responsibility
- Avoid oversized files; split pages, hooks, and presentational pieces before they become hard to navigate
- Prefer many focused modules over a few mega-files
- Same standard applies to Worker/API and shared analytics code when those land

## Styling rules

- Prefer Tailwind utilities
- Put reusable theme values in CSS variables on `:root` in `src/styles/globals.css`
- One small global stylesheet for document base behavior
- Responsive from the start (mobile, tablet, desktop)
- No CSS-in-JS; no Sass unless later justified in an ADR
- **Tailwind v4 CSS-variable utilities:** use shorthand `bg-(--surface)`, `text-(--text-primary)`, `border-(--border)` — not `bg-[color:var(--surface)]` (that form triggers Tailwind lint warnings)

## Routing expectations

Public, shareable URLs for concepts such as:

- User / username discovery
- League overview
- Manager profiles
- Player profiles
- Matchups / seasons / rivalries

Exact product route map is defined in later UI phases. Phase 01 only exposes technical shell routes (`/`, `/technical-status`).

## Non-goals for the frontend

- Server-side rendering frameworks
- Embedding Sleeper mutation flows
- Authentication UI
- Large scattered CSS file trees
