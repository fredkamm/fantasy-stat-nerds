# Phase D — Stripe Pro entitlement

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Phases B + C  
**Design:** `/workspace/fsn-audit/active/pro/` (onboard pay, tools hub, pricing mocks)  
**Master:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`

---

## End goal reminder

Pro is the **paid** tier. Free account keeps gated history. Tools require Pro. Lineup UI/API comes in Phase E; this phase makes **entitlement + paywall** real.

---

## Phase goal

1. Create Stripe Checkout (monthly subscription; price id configurable).  
2. Verify webhooks and upsert D1 entitlements.  
3. Implement `requirePro` for `/api/tools/*` (even if Lineup returns placeholder JSON until E).  
4. Tools hub + Account show upgrade / manage billing.  
5. Align with 3-step flow: after email + Sleeper link, pay is step 3.

---

## Prerequisites

- Stripe account (test mode)  
- Secrets in `.dev.vars` / wrangler: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`  
- Phase B entitlements table (or migrate now)  
- Local webhook forwarding documented (`stripe listen` or Cloudflare tunnel notes)

---

## Data model updates

On `entitlements` (or equivalent):

- `stripe_customer_id`  
- `stripe_subscription_id`  
- `status` (`inactive` | `active` | `past_due` | `canceled`)  
- `current_period_end` (nullable iso/unix)  
- `updated_at`  

Optional: `stripe_webhook_events` id table for idempotency.

---

## Backend (detailed)

### Routes

| Method | Path | Auth | Behavior |
|--------|------|------|----------|
| POST | `/api/billing/checkout` | Linked account | Create Checkout Session (mode subscription), success/cancel URLs back to app |
| POST | `/api/billing/portal` | Session | Customer Portal session URL |
| POST | `/api/stripe/webhook` | Stripe signature | Update entitlements |
| GET | `/api/tools/health` or lineup stub | Pro | Pro-only smoke endpoint until Phase E |

### Webhook handling

- Use raw body for signature verification  
- Handle at least:  
  - `checkout.session.completed` → attach customer/subscription, set active  
  - `customer.subscription.updated` → sync status/period  
  - `customer.subscription.deleted` → revoke Pro  
- Never trust client `?pro=1`  
- Idempotent on event id when possible  

### requirePro

- Session + linked Sleeper + `status === active` (define past_due policy: **deny Tools** until paid — document)  

---

## Frontend (detailed)

- Tools pages: if not Pro → paywall matching `fsn-signed-out-tools` / premium tools hub energy (signed-in variant)  
- Checkout button → redirect to Stripe  
- Success page: "You're set" → CTA Open Lineup (Phase E route can exist as stub)  
- Account: plan status, Upgrade, Manage billing (portal), logout  
- Sidebar: **PRO** badge when active (gold/teal per mocks)  
- Resume logic: visiting Lineup/Tools jumps to first missing step (auth → link → pay)

---

## Out of scope

- Porting lineup_checker logic (Phase E)  
- Coupons, annual plans, trials (unless Fred adds)  
- Invoice PDF UI  
- Changing Phase C history gates  

---

## Acceptance criteria

- [ ] Test-mode payment → webhook → `/api/me` shows Pro active  
- [ ] Cancel subscription → Tools deny within webhook processing  
- [ ] Non-Pro Tools API 403 `PRO_REQUIRED`  
- [ ] No Stripe secret in Vite env  
- [ ] Manual test script documented in PR  
- [ ] lint / typecheck / unit tests pass  

---

## Manual test script

1. Linked free user → Tools paywall → Checkout test card  
2. Webhook received → badge PRO  
3. Open Pro stub endpoint 200  
4. Portal cancel → Tools 403  

---

## Handoff to Phase E

Entitlement is trustworthy. Phase E replaces Tools stub with real Lineup.
