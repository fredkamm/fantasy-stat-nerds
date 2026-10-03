# Testing Strategy

Write tests only for billing, auth and gating, session safety, rate limiting, and core Lineup rules. At most four end-to-end specs: home load, sign-in, a public league page, and a Pro route gated for a free user.

Do not add render, CSS, snapshot, or trivial-helper tests.

Agents run only the tests for files they touched. CI runs the full suite. Never add tests unless asked.

- `npm run test` — Vitest (live Sleeper smoke skipped)
- `npm run test:e2e` — Playwright
- `npm run typecheck` / `npm run lint` / `npm run format:check`
