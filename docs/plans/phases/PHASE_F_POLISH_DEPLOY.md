# Phase F — Polish + production readiness

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Phases A–E (or ship after D with Lineup stub if Fred chooses)  
**Master:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`

---

## End goal reminder

Dogfood-ready three-tier product on fantasystatnerds.com: public history, free-account gates, Pro Lineup, reliable billing.

---

## Phase goal

1. Harden **3-step resume** (email → link Sleeper → pay → Lineup).  
2. Finish **Account** surfaces (status, portal, logout, unlink warnings).  
3. Production secrets + webhook + D1 migration runbook.  
4. Update status docs; smoke checklist for Fred.

---

## In scope (detailed)

### Funnel

- Single helper: `nextOnboardingStep(user)` → `magic_link | link_sleeper | pay | lineup | done`  
- Any Pro entry point routes through that step  
- No maze of competing Account/Pricing pages (per Design)

### Account page

- Email, linked Sleeper username + user id  
- Plan + status + period end  
- Buttons: Manage billing, Logout  
- Link/unlink Sleeper with confirm if unlinking loses free-account features  

### Ops docs

Update or add:

- `docs/CURRENT_STATUS.md` — program status  
- `docs/OPERATIONS_RUNBOOK.md` — D1 migrate, Stripe webhook URL, Resend domain, secrets list  
- Note ADR-004/007 supersession in `docs/decisions/` (new ADR-011+ or status banners)

### Quality

- Empty/error states on gated + Lineup pages  
- Rate-limit tuning if abuse shows in test  
- Confirm CORS: same-origin prod; localhost dev allowlist if needed  

### Optional E2E

- Playwright smoke for public overview  
- Auth E2E only if stable with test hooks — don't block release on flaky email  

---

## Out of scope

- New Pro tools  
- Assembled-season KV cache ADR implementation  
- Vitest major bump (deferred advisory)  

---

## Acceptance criteria

- [ ] Fred completes test-mode funnel on deployed preview/prod  
- [ ] Webhook works against deployed Worker  
- [ ] Secrets only in wrangler/prod secret store  
- [ ] CURRENT_STATUS + runbook updated  
- [ ] lint / typecheck / unit tests pass  
- [ ] Public free paths still work without login  

---

## Final smoke checklist (Fred)

1. Signed out: search → Overview / Seasons / Portfolio ✅  
2. Signed out: H2H blocked ✅  
3. Magic link → link Sleeper → My leagues ✅  
4. H2H / Drafts / Playoffs / manager ✅  
5. Tools → Checkout test → PRO badge ✅  
6. Lineup returns data ✅  
7. Logout → gated again ✅  

---

## Program complete

When the checklist passes, V1 accounts + Pro Lineup program is done. Later milestones: other tools, richer Pro history, audit pause with FSN Code Auditor.
