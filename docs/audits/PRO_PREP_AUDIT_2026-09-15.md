# Pro-prep audit — 2026-09-15

## Summary

**Overall assessment: The codebase is in excellent shape for Pro (Phase 0) work.**

Fantasy Stat Nerds is a clean, well-organized, TypeScript-strict React + Cloudflare Workers application. The architecture is sound, security fundamentals are in place, and documentation is accurate and comprehensive. The accountless design is deliberately documented (ADR-004) and the codebase separates concerns properly between UI, API, Sleeper client, normalization, and analytics.

**What's healthy:**
- TypeScript strict mode with zero `any` usage
- Zod runtime validation on all Sleeper API boundaries
- Comprehensive security headers (CSP, X-Frame-Options, etc.)
- Two-tier rate limiting (60 API/min, 20 heavy/min per IP+scope)
- No secrets in repository; proper `.env.example` / `.dev.vars.example`
- 322 passing unit tests with good coverage
- Clean directory structure by responsibility
- Documentation matches deployed behavior
- No TODO/FIXME/HACK comments in production code
- No `dangerouslySetInnerHTML` (XSS safe)
- All path parameters properly `encodeURIComponent`-ed (path traversal safe)

**What needs attention before Phase 0:**
- 2 ESLint errors (trivial fixes)
- 6 npm vulnerabilities in dev dependencies
- 152 Prettier formatting inconsistencies

---

## P0 findings (must fix before Phase 0)

### 1. ESLint errors (2 total)

**Where:** `src/pages/league/SeasonPage.tsx:108`, `src/components/league/pins/PinWell.tsx:21`

**Why it matters:** Lint failures block CI pipelines and indicate code quality issues. The SeasonPage issue is a React anti-pattern that could cause render cascades; the PinWell issue is a Fast Refresh limitation that degrades DX.

**Recommended fix:**
- `SeasonPage.tsx`: Replace `setOpenCard` in `useEffect` with `useMemo` to derive the default card from data without triggering a state update. The initial state should be computed directly from the data availability.
- `PinWell.tsx`: Move the `pinIconClass` export to a separate file (e.g., `pinConstants.ts`) so the component file exports only the React component, satisfying Fast Refresh requirements.

### 2. npm audit vulnerabilities (6 total)

**Where:** `@vitest/mocker` (moderate), `sharp` via `miniflare`/`wrangler` (high/critical)

**Why it matters:** While these are dev dependencies and don't ship to production, they represent supply chain risk and audit noise. The `sharp` vulnerability chain affects local dev and CI environments.

**Recommended fix:**
- Run `npm audit fix` to upgrade affected packages
- If wrangler/miniflare can't auto-fix, pin to fixed versions when released or document the accepted risk
- Consider adding `npm audit` to CI with appropriate severity threshold

---

## P1 findings (cleanup pass)

### 3. Prettier formatting inconsistencies (152 files)

**Where:** Scattered across `src/`, `worker/`, `shared/`, `index.html`, `public/`

**Why it matters:** Inconsistent formatting creates noisy diffs and merge conflicts. Before Phase 0 adds significant new code (auth, Stripe, Pro shell), the baseline should be clean.

**Recommended fix:** Run `npm run format` once to normalize all files, then commit as a standalone formatting-only PR. Consider adding `format:check` to CI if not already gated.

### 4. Large analytics module (880 lines)

**Where:** `worker/analytics/playoffImplications.ts`

**Why it matters:** While the file is logically cohesive (playoff math is complex), it exceeds the project's "no miles of lines" guideline and is harder to navigate/test in isolation.

**Recommended fix:** Consider splitting into:
- `playoffImplications/types.ts` — exported types and interfaces
- `playoffImplications/compare.ts` — record comparison functions
- `playoffImplications/enumerate.ts` — scenario enumeration logic
- `playoffImplications/index.ts` — main computation and re-exports

This is not urgent but would help maintainability before adding Pro-tier analytics.

### 5. Node engine version warnings

**Where:** `package.json` dependencies — `jsdom@30`, `react-router@8.3`, `undici@8.10`

**Why it matters:** These packages require Node ≥22.19–22.22 but the environment runs Node 22.14. While install completes and tests pass, this creates warning noise and potential runtime edge cases.

**Recommended fix:**
- Upgrade development Node.js to 22.22+ (or latest LTS when available)
- Or pin these packages to versions compatible with current Node

---

## P2 findings (nice later)

### 6. Path alias hygiene

**Where:** All import statements use relative paths (`../../shared/`, `../../../lib/`)

**Why it matters:** Deep relative imports are verbose and fragile during refactors. Path aliases improve readability.

**Recommended fix:** Add TypeScript path aliases in `tsconfig.*.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@shared/*": ["./shared/*"],
      "@worker/*": ["./worker/*"],
      "@/*": ["./src/*"]
    }
  }
}
```
Configure Vite resolver to match. Low priority — the current structure works and is consistent.

### 7. Test file organization

**Where:** Test files are colocated with source (e.g., `LeagueNav.test.tsx` next to `LeagueNav.tsx`)

**Why it matters:** This is a valid pattern but some test files are large (e.g., `normalize.test.ts` at 687 lines, `managerProfile.test.ts` at 535 lines). Consider splitting test fixtures into `__fixtures__` directories (some already exist in `worker/sleeper/__fixtures__`).

**Recommended fix:** Extract large test fixtures to dedicated fixture files for consistency with the Sleeper client pattern.

---

## Recommended cleanup order

Before Phase 0 begins, execute these in order:

1. **Fix ESLint errors** (30 min) — SeasonPage and PinWell
2. **Run `npm run format`** (5 min) — commit as standalone PR
3. **Run `npm audit fix`** (15 min) — upgrade dev dependencies
4. **Upgrade Node** (if feasible) or document engine mismatch acceptance

After Phase 0 shell is stable:

5. **Split playoffImplications.ts** (2-4 hours) — modularize analytics
6. **Add path aliases** (1-2 hours) — optional quality-of-life

---

## Pro readiness checklist

Phase 0 prerequisites — what must be true before auth/Stripe work begins:

| Item | Status | Notes |
|------|--------|-------|
| ESLint passes | ❌ Fix 2 errors | SeasonPage, PinWell |
| Prettier passes | ❌ Run format | 152 files |
| TypeScript strict, no `any` | ✅ | Already enforced |
| npm audit clean (high+) | ❌ Fix 6 vulns | Dev deps only |
| Tests pass | ✅ | 322/322 pass |
| Security headers | ✅ | CSP, X-Frame-Options, etc. |
| Rate limiting | ✅ | 60/20 per-IP tiers |
| No secrets in repo | ✅ | .env/.dev.vars gitignored |
| Zod validation at boundaries | ✅ | All Sleeper schemas |
| Documentation accurate | ✅ | Matches deployed code |
| Accountless assumption documented | ✅ | ADR-004 |

### Forward-looking notes for Phase 0:

**Auth-ready gaps (not blockers, but need ADRs):**
- Session cookie handling — decide on cookie attributes, SameSite, HttpOnly
- CSRF protection — if using cookie auth, implement token validation
- Webhook signature verification — Stripe webhooks must be validated

**Cache considerations:**
- Current 90s assembled-page cache is fine for anonymous
- Pro user pages must either bypass cache or vary by user identity
- Consider `Cache-Control: private` for authenticated responses

**Suggested ADR topics:**
- ADR-011: Authentication mechanism (magic link vs OAuth)
- ADR-012: Session storage (stateless JWT vs server sessions)
- ADR-013: Pro entitlement model (Stripe webhook → DB flag)
- ADR-014: Cache strategy for authenticated users

**Nav shell coupling:**
- Current `AppShell` + `LeagueNav` are suitable for the anonymous product
- Pro sidebar (per PREMIUM_SHELL_NAV_HANDOFF) requires new layout components
- Recommend building Pro shell as parallel component tree, not modifying existing

**Feature flag / entitlement seams:**
- No hard blockers found — routes are cleanly separated
- Pro tools can live under `/tools/*` with gate at route level
- History routes (`/leagues/*`) can remain ungated as specified

---

## Out of scope / not checked

The following were explicitly excluded from this audit:

- **Design critique** — UI/UX consistency was not evaluated unless it blocked engineering standards
- **E2E test execution** — Playwright tests exist but were not run (would require browser)
- **Production performance profiling** — Cold dynasty walks are documented as slow; no load testing performed
- **Live Sleeper API reconciliation** — Numbers were not spot-checked against Sleeper UI
- **Dependency license audit** — npm packages were not checked for license compatibility
- **WCAG accessibility certification** — Basic a11y exists; not a formal audit
- **Bundle size analysis** — No webpack-bundle-analyzer or similar run
- **Mobile device testing** — Responsive design exists; not tested on physical devices
- **SEO audit** — Meta tags exist and look correct; not validated with tools
- **Pro feature implementation** — Per brief, no auth/Stripe/Pro features were built

---

*Audit performed by: Cloud Agent*
*Repository: fredkamm/fantasy-stat-nerds*
*Commit: HEAD at audit time*
