# Phase C — Free-account feature gates

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Phase B (session + Sleeper link) on main  
**Master:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`

---

## End goal reminder

Fantasy Stat Nerds becomes three-tier. This phase implements the **middle tier enforcement**: deeper history requires a free account with Sleeper linked. Public free pages stay open. Pro/Tools still wait for D/E.

---

## Phase goal

1. Codify a single **entitlement helper** used by Worker routes and mirrored in the SPA.  
2. **Block** anon (and email-only) users from H2H, Playoffs, Drafts, and manager/individual user pages — on **API and UI**.  
3. Keep **Overview, Leaguemates, Seasons, Portfolio**, discovery/search fully public.  
4. Provide a clean **sign-in / link Sleeper interstitial** when a gated link is hit, then return the user to the intended URL.

---

## Prerequisites

- Phase B: magic link, session cookie, `/api/me`, sleeper link, My leagues  
- Sidebar from Phase A already links to gated pages — those links must now enforce access  
- Read master access matrix before changing any route

---

## Access matrix (source of truth)

| Surface | Anon | Session only (no Sleeper link) | Session + Sleeper link | Pro |
|---------|------|--------------------------------|------------------------|-----|
| Home search / leagues list | ✅ | ✅ | ✅ | ✅ |
| Overview | ✅ | ✅ | ✅ | ✅ |
| Leaguemates | ✅ | ✅ | ✅ | ✅ |
| Seasons / matchups | ✅ | ✅ | ✅ | ✅ |
| Portfolio | ✅ | ✅ | ✅ | ✅ |
| H2H / rivalries | ❌ | ❌ (prompt link) | ✅ | ✅ |
| Playoffs | ❌ | ❌ (prompt link) | ✅ | ✅ |
| Drafts / pick lineage | ❌ | ❌ (prompt link) | ✅ | ✅ |
| Manager / individual user pages | ❌ | ❌ (prompt link) | ✅ | ✅ |
| Tools / Lineup | ❌ | ❌ | ❌ paywall (D) | ✅ (E) |

**Rule:** "Free account features" always mean **session + sleeper_links row**. Email-only is not enough.

---

## Backend (detailed)

### Entitlement module

Create something like `worker/auth/entitlements.ts` (name to fit repo layout):

- `getSessionUser(request)` → user | null  
- `requireSession(request)` → 401 JSON `{ code: "AUTH_REQUIRED" }`  
- `requireLinkedSleeper(request)` → 401 or 403 `{ code: "SLEEPER_LINK_REQUIRED" }`  
- `requirePro(request)` → stub for Phase D (may 403 `PRO_REQUIRED`)

### Apply `requireLinkedSleeper` to existing handlers for

Map exact paths from current Worker router (inspect `worker/` — names may differ):

- H2H board / matchup / rivalry endpoints  
- Playoffs / playoff-implications (if treated as playoffs surface)  
- Drafts / pick lineage endpoints  
- Manager profile endpoints  

**Do not** wrap: health, discovery/username search, league overview, members/leaguemates, seasons/matchups public reads, portfolio.

### Error shape

Consistent JSON:

```json
{ "error": "Forbidden", "code": "SLEEPER_LINK_REQUIRED", "message": "Link a Sleeper username to view this." }
```

No stack traces. No silent empty 200s that look like "no data."

### Tests

- Unit tests: matrix table for anon / session / linked  
- At least one integration-style test per gated route group if patterns exist  

---

## Frontend (detailed)

### Route guards

- Wrapper for gated pages: if anon → Sign in CTA; if session without link → Link Sleeper CTA; else render page  
- Preserve `returnTo` query or location state  

### Sidebar

- Gated items visible but affordance shows lock or routes through interstitial (pick one UX and stay consistent)  
- Public items unchanged  

### Deep links

- Shared URLs to H2H/manager when anon should not leak data via API even if UI is guessed  

### Copy

- Short, honest: "Sign in and link Sleeper to unlock H2H, playoffs, drafts, and manager pages. Overview and seasons stay free."

---

## Out of scope

- Stripe / Pro badge logic beyond leaving Tools as visual gate  
- Redesigning gated page content  
- Softening public pages  
- D1 schema changes beyond what Phase B already has (unless a `return_to` is stored — prefer client returnTo)

---

## Acceptance criteria

- [ ] Anon: Overview / Leaguemates / Seasons / Portfolio / search work  
- [ ] Anon: H2H / Playoffs / Drafts / manager **API** return 401/403 (verify in Network tab)  
- [ ] Linked user: all free-account pages work  
- [ ] Email-only user: prompted to link; cannot load gated API data  
- [ ] Return-to after link works for at least one gated page  
- [ ] `npm run lint`, `typecheck`, `test:unit` pass  
- [ ] Short note in `docs/CURRENT_STATUS.md`

---

## Manual test script

1. Signed out → open Overview ✅ → open H2H ❌  
2. Sign in, skip link → H2H prompts link  
3. Link Sleeper → H2H/Playoffs/Drafts/manager ✅  
4. Portfolio still works signed out ✅  

---

## Handoff to Phase D

Gates are real. Phase D adds Stripe and `requirePro` for Tools.
