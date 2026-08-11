# Testing Strategy

## Goals

Protect data integrity and UI honesty: validated Sleeper inputs, correct normalization, trustworthy analytics, and accessible responsive UI.

## Layers

| Layer | Focus | Tooling (Phase 01) |
|---|---|---|
| Unit | Pure functions, health payload builders, small helpers | Vitest |
| Component | App mount / route render | Vitest + React Testing Library + jsdom |
| Browser / e2e | Shell render + `/api/health` | Playwright |
| Integration (later) | Worker ↔ Sleeper (mocked) | TBD in API phases |

## Commands

- `npm run test` / `npm run test:unit` — Vitest
- `npm run test:e2e` — Playwright (starts Vite+Cloudflare via `webServer`)
- `npm run typecheck` — `tsc -b`
- `npm run build` — production client + Worker build
- `npm run lint` / `npm run format:check`

## Rules aligned with product

- Tests must assert that missing data does **not** become zero by accident
- Manager vs franchise separation should have explicit unit coverage when those models exist
- Prefer fixtures of realistic Sleeper-shaped JSON over inventing domain shortcuts in tests

## Phase 01 coverage

- App mounts and home route heading renders
- `createHealthResponse` structure
- Playwright: home route visible; `GET /api/health` JSON shape
