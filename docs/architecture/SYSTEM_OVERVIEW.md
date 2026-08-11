# System Overview

## Purpose

Fantasy Stat Nerds is a read-only, accountless browser application that fetches public Sleeper NFL fantasy data, validates and normalizes it in memory, calculates statistics, and presents historical and cross-league analytics.

## High-level architecture

```text
Browser (React + Vite + TypeScript + Tailwind)
   |
   |  /api/*
   v
Cloudflare Worker API (@cloudflare/vite-plugin + wrangler.jsonc)
   |
   +--> Official Sleeper public API (not wired yet — Phase 03+)
   |
   +--> Optional short-lived Cloudflare cache (non-authoritative)
```

Phase 01 delivers the SPA + Worker foundation (`GET /api/health`). Product UI and Sleeper access come later.

## Core principles

| Principle | Meaning |
|---|---|
| Sleeper is source of truth | No application database of league history |
| Accountless | Username entry only; no auth |
| Read-only | Never mutate Sleeper data |
| Calculate in memory | Normalize → compute → display |
| One phase at a time | Documentation preserves context between sessions |
| Clean modular codebase | Clear directories; focused files—no mile-long modules |

## Major subsystems (planned)

1. **UI shell** — responsive layout, routing, design tokens
2. **Worker API** — thin, typed endpoints that proxy/aggregate Sleeper calls
3. **Sleeper client** — request, validate, and type external responses
4. **Normalization** — map Sleeper payloads into runtime domain models
5. **Analytics engines** — pure TypeScript calculations (H2H, playoffs, ownership, drafts, etc.)
6. **Optional cache** — short TTL only to reduce duplicate Sleeper traffic

## What is intentionally absent

- Application database (D1, SQLite, Drizzle, migrations)
- User accounts / OAuth
- Redis / BullMQ
- Next.js or other SSR frameworks
- Commissioner / write operations against Sleeper

## Related documents

- [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md)
- [CLOUDFLARE_ARCHITECTURE.md](./CLOUDFLARE_ARCHITECTURE.md)
- [DATA_FLOW.md](./DATA_FLOW.md)
- [RUNTIME_DATA_MODEL.md](./RUNTIME_DATA_MODEL.md)
- [FUTURE_PROVIDER_ARCHITECTURE.md](./FUTURE_PROVIDER_ARCHITECTURE.md)
