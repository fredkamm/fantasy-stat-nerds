# Testing Strategy

## Goals

Protect data integrity and UI honesty: validated Sleeper inputs, correct normalization, trustworthy analytics, and accessible responsive UI.

## Layers

| Layer | Focus | Tooling |
|---|---|---|
| Unit | Pure functions, schemas, HTTP client behavior | Vitest |
| Component | App mount / route render | Vitest + React Testing Library + jsdom |
| Browser / e2e | Critical UI flows + `/api/health` | Playwright |
| Live Sleeper smoke | Optional network verification | `npm run test:sleeper:live` |

## Commands

- `npm run test` / `npm run test:unit` — Vitest (live smoke skipped)
- `npm run test:sleeper:live` — optional live Sleeper smoke (`fredkamm`)
- `npm run test:e2e` — Playwright
- `npm run typecheck` / `npm run build` / `npm run lint` / `npm run format:check`

## Rules aligned with product

- Tests must assert that missing data does **not** become zero by accident
- Manager vs franchise separation should have explicit unit coverage when those models exist
- Prefer fixtures of realistic Sleeper-shaped JSON over inventing domain shortcuts in tests

## Coverage notes

- Phase 01/02: shell, design-system UI smoke, health API
- Phase 03: Sleeper Zod fixtures, 404/null-not-found, 429/5xx/timeout retries, optional live smoke
