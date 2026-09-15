# Cursor plan — P0 hygiene only

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Owner handoff:** Lives in `docs/audits/` — Cursor reads it from the repo  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Context doc:** `docs/audits/PRO_PREP_AUDIT_2026-09-15.md` (prefer latest checkpoint; merge PR #3 if still open)

---

## Goal

Make lint, format, and `npm audit` clean on main so Phase 0 / Pro work does not start on a noisy baseline.

This is **hygiene only**. No features, no perf work, no Pro/auth/Stripe, no sidebar shell, no database, no file splits of large analytics modules.

---

## In scope (do these)

### 1. Fix 2 ESLint errors

| File | Issue | Direction |
|---|---|---|
| `src/components/league/pins/PinWell.tsx` (~line 21) | `react-refresh/only-export-components` — exported non-component (`pinIconClass`) | Prefer move `pinIconClass` (and any shared pin class constants) into a tiny sibling module e.g. `pinStyles.ts` / `pinClasses.ts`. Only use an eslint-disable if a split is clearly wrong. |
| `src/pages/league/SeasonPage.tsx` (~line 108) | Cascading render from `useEffect` + `setOpenCard` | Replace with derived initial state or `useMemo` / controlled state pattern that satisfies the lint rule. Do not silence the rule. |

Acceptance: `npm run lint` exits 0.

### 2. Prettier format cleanup

- Run `npm run format` once.
- Commit **all** formatting changes as their own commit (or one PR commit message section) separate from logic fixes if practical.

Acceptance: `npm run format:check` exits 0.

### 3. npm audit (dev deps)

- Run `npm audit` and `npm audit fix` within semver-safe bounds.
- If high/critical remain (e.g. transitive `sharp` via wrangler/miniflare), document what remains in the PR body and only add `overrides` if a known safe pin exists — do not invent overrides.
- Re-run unit tests after any lockfile change.

Acceptance:
- `npm run test:unit` passes.
- PR body lists remaining `npm audit` findings (if any) with “dev-only / deferred” notes.

---

## Out of scope (do NOT do)

- Cheap perf (prefetch, progressive load, skeletons, TTL changes)
- Assembled-season cache / KV / D1 / any persistence
- CORS headers or auth middleware (Phase 0 ADR later)
- `@shared` path aliases (P1)
- Splitting `worker/analytics/playoffImplications.ts` (P1 / milestone)
- Dependency major bumps (`vitest` 3→5, `typescript` 6→7, etc.)
- Design / UI changes
- Docs TODO cleanup (P1) unless a doc edit is required to note remaining audit items
- Pro tools, accounts, Stripe, sidebar nav

---

## Suggested commit / PR shape

Prefer **one PR** titled roughly: `chore: P0 hygiene — lint, format, npm audit`

Optional commit split inside the PR:
1. `fix: resolve ESLint errors in PinWell and SeasonPage`
2. `chore: apply Prettier across repo`
3. `chore: npm audit fix (lockfile)`

---

## Verification checklist (Cursor must run)

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:unit
npm audit
```

All of `lint`, `format:check`, `typecheck`, and `test:unit` must pass before asking Fred to merge.

---

## Done when

- [ ] Lint clean
- [ ] Format clean
- [ ] Typecheck clean
- [ ] Unit tests pass
- [ ] Audit remaining issues (if any) called out in PR description
- [ ] No unrelated refactors in the diff

---

## After merge (not this Cursor job)

Next product sequencing (Head Dev / Fred): Phase 0 ADRs (auth, storage, Stripe, CORS) and Pro shell — separate plans. Cheap perf stays parked until Fred reopens it.
