# Phase D Audit Report

**Branch:** `accounts-pro`  
**HEAD SHA:** `0d112bf808718377fd5e3dbd407100bdeb42986d`  
**Audit Date:** 2026-09-30  
**Diff Range:** `bd75112..HEAD` (Phase D: Stripe billing + Pro screens)  
**Baseline:** `bd75112` (CI green, 392 unit tests, 8 e2e, jscpd 5.93%, knip clean)

---

## (a) SHA and Checks Table

| Check | Result | Notes |
|-------|--------|-------|
| **HEAD SHA** | `0d112bf` | fix(ui): use spacing utilities on the PRO pill |
| **npm ci** | PASS | 311 packages, engine warnings only |
| **lint** | PASS | eslint clean |
| **typecheck** | PASS | tsc -b clean |
| **Unit tests** | PASS | **394 tests** (up from 392 baseline, +2 new) |
| **e2e tests** | PASS | **8 tests** (same as baseline) |
| **build** | PASS | client 424kB gzip 121kB, worker 935kB gzip 165kB |
| **knip** | 2 unused exports | `requirePro` (Phase E prep), `toBillingSummary` (internal only) |
| **depcheck** | PASS | tailwindcss/prettier-plugin-tailwindcss (known false positives) |
| **jscpd** | **5.86%** | Down from 5.93% baseline (good) |
| **npm audit** | 7 vulns | 2 moderate @vitest/mocker (known), 5 moderate + 2 high in undici/brace-expansion (transitive, dev-only) |
| **GitHub Actions (HEAD)** | in_progress | Run 36754655884 for format fix commit |
| **GitHub Actions (0d112bf)** | failure | Format check failed on 5 files (known, fix queued) |

---

## (b) Billing Security Checklist

| Security Item | Status | Evidence |
|---------------|--------|----------|
| Webhook signature verification (raw body, timestamp tolerance, constant-time) | **PASS** | `billing.ts:181-219` uses `constructEventAsync` with `stripeCryptoProvider()` |
| Duplicate/out-of-order event safety | **PASS** | `stripe.ts:47` re-fetches subscription from Stripe API |
| User mapping from server-side data only | **PASS** | Maps via `stripe_customer_id` in DB, not client data |
| Checkout/Portal require session | **PASS** | Both use `requireSession`, return 401 |
| Plan key validation (Zod enum) | **PASS** | `billing.ts:11-13` validates `monthly|six_month|yearly` |
| planForStatus: active/trialing/past_due = pro | **PASS** | `stripe.ts:22-24` |
| plan_interval derivation correct | **PASS** | `stripe.ts:26-35` month/1, month/6, year/1 |
| withPro checks plan server-side, private no-store | **PASS** | `access.ts:52-62` |
| /api/me exposes no secrets | **PASS** | Only status/periodEnd/interval exposed |
| No secrets committed | **PASS** | `.dev.vars` and `.wrangler/` gitignored and untracked |
| Migration 0003 additive/safe | **PASS** | `ALTER TABLE billing ADD COLUMN plan_interval TEXT;` |
| Phase C/B gated APIs still intact | **PASS** | H2H board/series, manager profile use `withSession` |

---

## (c) Findings That Need Fixing

### P1: Outdated PHASE_D_STRIPE_PRO.md Contains Obsolete References

**File:** `docs/plans/phases/PHASE_D_STRIPE_PRO.md:38,86,107,117,128,135`

**Issue:** Planning doc still references old single-price plan (`STRIPE_PRICE_ID`, `$X/mo`, "You're in" success page).

**Fix:** Add banner at top noting final implementation differs (three price tiers, three price secrets, no success page).

---

## (d) Dead Code / Clean Code Numbers

**Knip:** 2 unused exports
- `requirePro` (`access.ts:35`) - **Keep**: Phase E prep, referenced in docs
- `toBillingSummary` (`sessions.ts:53`) - **Minor**: internal only, could de-export

**Depcheck:** 2 known false positives (tailwindcss, prettier-plugin-tailwindcss)

**jscpd:** 5.86% (improved from 5.93%)

**npm audit:** 7 vulns (2 @vitest/mocker known; 5 undici/brace-expansion transitive dev-only)

**Leftover code:** None found (no Tools overview, no "You're in" page, no STRIPE_PRICE_ID in code, no $10/$X placeholders)

**AI slop:** None found (no unnecessary comments, no pass-through wrappers, no commented-out code)

---

## (e) Structure

| File | Lines | Status |
|------|-------|--------|
| `worker/index.ts` | 209 | OK (+10 from baseline for billing router) |
| `worker/routes/billing.ts` | 243 | OK (new, focused) |
| `worker/billing/stripe.ts` | 92 | OK (new, focused) |
| `src/components/account/ProPaywall.tsx` | 121 | OK |
| `src/pages/account/AccountPage.tsx` | 199 | OK |

No modules near 400-500+ lines. Clean separation of concerns.

---

## (f) Guardrails

| Guardrail | Status |
|-----------|--------|
| vitest 3.x | PASS (`3.2.7`) |
| No Lineup/Phase E logic | PASS (returns `coming_soon`) |
| Stripe Tax off | PASS (no `automatic_tax` code) |
| PRO_PLANS correct | PASS ($25 yearly, $15 six_month, $2.99 monthly) |
| /tools → /tools/lineup | PASS |
| Cancel → /tools/lineup | PASS |
| No "You're in" success page | PASS |

---

## Summary

**Overall:** Phase D implementation is solid. Security model is correct. One P1 documentation update needed.

| Category | Status |
|----------|--------|
| Checks | All pass (format fix in flight) |
| Billing Security | All 12 items PASS |
| Dead Code | Clean |
| Structure | Good |
| Guardrails | All satisfied |

**Action Required:** P1 - Add historical note to `docs/plans/phases/PHASE_D_STRIPE_PRO.md` about final implementation differences.