# Pro-prep audit — 2026-09-15

## Summary

Fantasy Stat Nerds is in **healthy shape** for its current accountless MVP. The codebase is well-organized, TypeScript strict mode passes, and 322 unit tests pass. Security fundamentals (rate limits, input validation, headers) are solid for a read-only public app.

**Before Phase 0 (accounts + Stripe + Pro shell):**
- 2 lint errors must be fixed
- 152 Prettier formatting inconsistencies should be auto-fixed
- npm audit vulnerabilities are dev-only and low-risk but should be addressed
- No CORS or auth middleware patterns exist—Phase 0 will need to add these from scratch
- No feature-flag or entitlement infrastructure exists yet

The codebase does not have hidden tech debt that would block Pro features. The main work is additive (auth, billing, entitlement checks, sidebar nav) rather than fixing broken foundations.

---

## P0 findings (must fix before Phase 0)

### P0-1: ESLint errors block CI

**Where:** `src/components/league/pins/PinWell.tsx`, `src/pages/league/SeasonPage.tsx`

**Why it matters:** 2 lint errors fail `npm run lint`. CI should gate PRs on lint; broken lint hides future issues.

**Recommended fix:**
- `PinWell.tsx:21` — Move exported constants (`pinIconClass`) to a separate file, or mark the file `// eslint-disable-next-line react-refresh/only-export-components` if the export is intentional.
- `SeasonPage.tsx:108` — Replace the `useEffect` + `setOpenCard` pattern with a derived initial state or `useMemo` to avoid the cascading-render lint violation.

---

### P0-2: Prettier format drift (152 files)

**Where:** Output of `npm run format:check` lists 152 files with whitespace/formatting issues across `shared/`, `src/`, `worker/`, `index.html`, `public/`.

**Why it matters:** Inconsistent formatting creates noisy diffs, merge conflicts, and reduces code-review signal.

**Recommended fix:** Run `npm run format` once and commit the result as a standalone "format cleanup" commit before any Pro work lands.

---

### P0-3: npm audit vulnerabilities in dev dependencies

**Where:** `npm audit` reports 6 vulnerabilities (1 moderate, 4 high, 1 critical) in:
- `@vitest/mocker` → path traversal (dev only)
- `sharp` → libheif CVEs (transitive via `miniflare` → `wrangler` / `@cloudflare/vite-plugin`)

**Why it matters:** Although these are dev-time dependencies and not shipped to production, security scans (Snyk, Dependabot) will flag them, and a future supply-chain compromise is plausible.

**Recommended fix:**
- Run `npm audit fix` to pull patched versions.
- If fixes are not yet available upstream, pin `overrides` in `package.json` or track issues in the issue tracker.
- Re-audit after Phase 0 completes.

---

### P0-4: No CORS policy for authenticated API calls

**Where:** `worker/index.ts`, `worker/http/securityHeaders.ts`

**Why it matters:** The current Worker returns no `Access-Control-*` headers. For Phase 0, if the frontend and API share the same origin this is fine, but if:
- a mobile app or external client calls `/api/tools/*`, or
- dev servers run on different ports,

requests will fail. Once accounts exist, CORS must be explicit and restrictive.

**Recommended fix (Phase 0 task, not now):**
- Add an ADR topic: "CORS policy for authenticated endpoints."
- Decide on allowed origins (production domain only, or include `localhost:3000` for dev).
- Implement preflight handling for `OPTIONS` and appropriate headers.

---

## P1 findings (cleanup pass)

### P1-1: Deep relative imports from src/ to shared/

**Where:** 20+ files in `src/components/**` use `../../../shared/...` imports.

**Why it matters:** Fragile and hard to refactor. If the directory structure changes, many imports break.

**Recommended fix:** Configure TypeScript path aliases in `tsconfig.app.json`:
```json
"paths": {
  "@shared/*": ["../shared/*"]
}
```
And update Vite `resolve.alias` accordingly. Then bulk-replace `../../../shared/` → `@shared/`.

---

### P1-2: Large analytics module (880 lines)

**Where:** `worker/analytics/playoffImplications.ts`

**Why it matters:** Single-file modules above ~500 lines become hard to navigate and test in isolation.

**Recommended fix:** Extract sub-concerns (e.g., `tiebreakers.ts`, `scenarioEnumeration.ts`, `clinchMath.ts`) when the next iteration touches this file. Not urgent, but flag for Phase 19 if playoff-implications work continues.

---

### P1-3: Outdated dependencies (minor versions)

**Where:** `npm outdated` shows 23 packages behind their latest minor/patch versions (e.g., `@cloudflare/vite-plugin`, `vitest`, `wrangler`, `lucide-react`, etc.).

**Why it matters:** Minor updates often include bug fixes, performance improvements, and security patches.

**Recommended fix:**
- Run `npm update` (respects semver ranges).
- Manually bump major upgrades (`typescript` 6→7, `vitest` 3→5, `@testing-library/jest-dom` 6→7) in a separate PR with test verification.

---

### P1-4: Service worker console.warn in production

**Where:** `src/lib/pwa/registerServiceWorker.ts:8`

```ts
console.warn("FSN service worker registration failed", error);
```

**Why it matters:** Console warnings appear in user DevTools. Use a structured logger or remove/silence in production.

**Recommended fix:** Guard with `if (import.meta.env.DEV)` or replace with silent error reporting.

---

### P1-5: Docs with TODO/WIP markers

**Where:** `docs/future/README.md`, `docs/future/PRODUCT_IDEAS.md`, `docs/deployment/CACHE_AND_RUNTIME_NOTES.md`, several architecture docs.

**Why it matters:** Markers indicate incomplete documentation that may confuse future developers or auditors.

**Recommended fix:** Audit each TODO—either complete the section or remove the marker and note "Not planned" / "Out of scope."

---

## P2 findings (nice later)

### P2-1: No path-alias IntelliSense for shared/

**Where:** `tsconfig.json` references four sub-configs but none define path aliases.

**Why it matters:** IDE autocomplete defaults to deep relative paths. Low friction but slightly worse DX.

**Recommended fix:** Same as P1-1 but lower priority.

---

### P2-2: Missing skip-link landmark

**Where:** `src/components/layout/AppShell.tsx` (assumed based on layout structure)

**Why it matters:** WCAG recommends a skip-to-main link for keyboard users. The release checklist notes "Skip link" as complete, but a second pass could verify it is visible on focus.

**Recommended fix:** Confirm the skip link is keyboard-focusable and styled visibly on `:focus-visible`.

---

### P2-3: Bundle/route-level code-splitting not explicit

**Where:** `src/app/router.tsx` imports all pages synchronously.

**Why it matters:** As the app grows (Pro tools, account flows), the initial bundle will bloat.

**Recommended fix:** Use React Router's lazy route pattern (`lazy: () => import(...)`) for heavy pages (`DraftPage`, `SeasonPage`, future `/tools/*`).

---

### P2-4: No explicit `robots.txt` or sitemap

**Where:** `public/` does not contain `robots.txt` or `sitemap.xml`.

**Why it matters:** SEO hygiene; search engines index the site more predictably.

**Recommended fix:** Add a minimal `robots.txt` (allow all) and consider a dynamic sitemap for league pages if SEO matters.

---

## Recommended cleanup order

| # | Task | Priority | Effort |
|---|------|----------|--------|
| 1 | Fix 2 lint errors | P0 | 15 min |
| 2 | Run `npm run format` and commit | P0 | 5 min |
| 3 | Run `npm audit fix` and verify tests | P0 | 15 min |
| 4 | Add path aliases for `@shared/*` | P1 | 30 min |
| 5 | Silence SW console.warn in prod | P1 | 5 min |
| 6 | Review/clear TODO markers in docs | P1 | 30 min |
| 7 | Minor dependency updates (`npm update`) | P1 | 20 min |
| 8 | Lazy-load heavy routes | P2 | 45 min |
| 9 | Add robots.txt | P2 | 5 min |

Total estimated effort for P0 + P1: ~2 hours of focused cleanup.

---

## Pro readiness checklist

Before Phase 0 (accounts + Stripe + Pro shell) begins, ensure:

- [ ] **Lint and format pass** — CI should block on failures.
- [ ] **npm audit clean** — No high/critical vulnerabilities (even in dev deps).
- [ ] **ADR drafted: Auth strategy** — Magic link vs OAuth, session storage (cookie vs token), CSRF.
- [ ] **ADR drafted: Database/persistence** — User table, entitlement table, Sleeper-link table. D1 vs external.
- [ ] **ADR drafted: Billing/Stripe** — Checkout flow, webhook verification, entitlement sync.
- [ ] **ADR drafted: CORS policy** — Allowed origins, preflight handling.
- [ ] **Feature-flag seam identified** — Where Pro checks will gate UI and API (e.g., middleware in Worker, context in React).
- [ ] **Sidebar nav design approved** — Current top nav is not compatible with the planned Pro shell (see `PREMIUM_SHELL_NAV_HANDOFF`).
- [ ] **No hardcoded accountless assumptions** — Reviewed; none found that would block accounts. Providers are request-scoped, not user-scoped.

---

## Out of scope / not checked

The following areas were **not audited** per the brief:

1. **Design/UX critique** — UI consistency is out of scope unless it blocks engineering standards.
2. **Full WCAG accessibility audit** — Smoke-level check only; no axe/Lighthouse deep scan.
3. **End-to-end test coverage** — E2E tests exist but coverage depth was not measured.
4. **Performance profiling** — No Lighthouse or bundle-analyzer runs; relied on documented limitations.
5. **Live Sleeper number reconciliation** — Fixture-based analytics tests exist; live data spot-checks remain owner responsibility.
6. **Mobile device testing** — Responsive CSS reviewed; no physical device or emulator testing.
7. **Pro feature implementation** — Audit recommends only; no auth, Stripe, or tool code added.
8. **CI/CD pipeline audit** — Assumed GitHub Actions or similar; not inspected.
9. **Third-party service security (Cloudflare, Sleeper)** — Out of scope.
10. **Legal/ToS/Privacy copy** — Noted as needed for Phase 0; not reviewed for content.

---

*Audit performed by Cloud Agent. Report delivered to `docs/audits/PRO_PREP_AUDIT_2026-09-15.md`.*
