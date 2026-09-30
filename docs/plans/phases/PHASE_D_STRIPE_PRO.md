# Phase D: Stripe Pro

**Repo:** `fredkamm/fantasy-stat-nerds`, branch `accounts-pro` (never `main`)
**Prepared by:** FSN Head Dev, 2026-09-28 (replaces the 2026-09-15 draft)
**Depends on:** Phases A, B and C on `accounts-pro`, head `d7a4b62` or later
**Specs:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`, `PHASE_C_ACCOUNT_GATES.md` (the `withSession` gate this phase copies)
**Design:** the 3-step Pro path is locked (email, then link Sleeper, then pay, then Lineup). The Phase D screens (Lineup paywall, confirming payment, Account plan section) get a fresh Designer handoff before run D2. Run D1 is backend only and does not wait on design.

Two Cursor runs. Each run: do the steps in order, run lint, typecheck, test and build **once at the end**, then push. Do not write new tests. Existing tests must keep passing.

---

## 1. End goal

A signed-in user with a linked Sleeper account can pay for Pro through Stripe Checkout. A verified Stripe webhook flips `users.plan` to `pro` in D1. Pro-only APIs check that flag on the server. The user manages or cancels billing in the Stripe Customer Portal, and when the subscription ends the webhook flips them back to `free`. The client never decides who is Pro.

Lineup itself is Phase E. This phase only makes the entitlement real and gives Phase E a `withPro` gate to put Lineup behind.

---

## 2. What already exists (don't rebuild it)

- `worker/db/migrations/0001_init_auth.sql`: `users.plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro'))`. **This column stays the single source of truth for Pro checks.** Phase D adds a billing table for Stripe state and writes `users.plan` from it.
- `worker/auth/sessions.ts`: `resolveSession` already selects `u.plan`, so every session already knows the plan. `getSessionUser` returns `{ user: { id, email, plan }, sleeperLink, setCookie }`.
- `worker/auth/access.ts` (Phase C): `authRequired`, `requireSession`, `withSession`. `withSession` runs the check before the handler and sets `Cache-Control: private, no-store` through `withSetCookie(response, cookie, cacheControl)`.
- `worker/http/sameOrigin.ts`: `rejectCrossOrigin` for browser POSTs.
- `worker/http/readLimitedJson.ts`: 4 KB JSON reader. **Not** usable for the webhook, which needs the raw body.
- `worker/routes/accountRouter.ts`: `routeAccountApi` pattern. `worker/index.ts` calls it after rate limits.
- `worker/env.ts`: `readAuthEnv` pattern (returns `null` for a missing key; the route answers 503). `worker/resend-secret.d.ts` declares the optional secret on `Env`.
- `shared/api/account.ts`: `MeResponse.user.plan` is already `"free" | "pro"`.
- Front end: `src/components/account/PlanBadge.tsx` (shows FREE or PRO, grey), `src/pages/account/AccountPage.tsx` (no plan section yet), `src/pages/tools/ToolsPage.tsx` ("Sign in to unlock tools", no signed-in states), `src/pages/tools/LineupPlaceholderPage.tsx` (public placeholder), `src/lib/auth/returnTo.ts` (Phase C), `SessionGate` in `src/components/account/SignInPrompt.tsx`.

---

## 3. Decisions for this phase

- **SDK:** the official `stripe` npm package, using its fetch HTTP client and `constructEventAsync` with the SubtleCrypto provider (both work on Workers). Pin `apiVersion` to the version the installed package ships with. No hand-written signature code.
- **One Pro tier, three prices.** Monthly $2.99, every 6 months $15, yearly $25. Names and prices live in `PRO_PLANS` in `shared/api/billing.ts`. Yearly is the default on the paywall. The browser sends only a plan key (`monthly`, `six_month`, or `yearly`). The Worker maps that key to `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH`, or `STRIPE_PRICE_YEARLY`. Never hardcode a price string elsewhere.
- **Who is Pro:** subscription status `active`, `trialing`, or `past_due` means `pro`. Anything else (`unpaid`, `canceled`, `incomplete`, `incomplete_expired`, `paused`) means `free`. A failed renewal keeps Pro while Stripe retries. When retries run out, Stripe cancels the subscription and the webhook drops the user to `free`.
- **Cancel:** cancelling in the portal sets `cancel_at_period_end`. The user stays Pro until the period ends, then Stripe sends `customer.subscription.deleted` and they go back to free. Checkout cancel returns to `/tools/lineup`.
- **Checkout needs a linked Sleeper account** (step 3 comes after step 2). Pro API checks need only session plus `plan = 'pro'`. Phase E's Lineup handler checks the Sleeper link itself, since it needs the user id.
- **Webhook state:** on every handled event, fetch the subscription fresh from Stripe and write that. Events can arrive out of order or twice, and writing the latest state makes both harmless, so no event-id table is needed. The same write stores `plan_interval` from the subscription item (`month`/`1` monthly, `month`/`6` six_month, `year`/`1` yearly, otherwise null).
- **After paying, go straight to Lineup.** `/billing/success` shows "Confirming your payment" and re-reads `/api/me` until `plan` is `pro`, then navigates to `/tools/lineup`. There is no separate success page and no Tools overview.

---

## 4. Data model

New migration `worker/db/migrations/0002_billing.sql`:

```sql
CREATE TABLE billing (
  user_id                 TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  stripe_customer_id      TEXT NOT NULL UNIQUE,
  stripe_subscription_id  TEXT UNIQUE,
  status                  TEXT,
  current_period_end      INTEGER,
  cancel_at_period_end    INTEGER NOT NULL DEFAULT 0,
  updated_at              INTEGER NOT NULL
);
```

- `status` is the raw Stripe subscription status (null until the first subscription).
- `current_period_end` is epoch ms. In the current Stripe API it lives on the subscription **item** (`items.data[0].current_period_end`, seconds), not on the subscription.
- Every write that changes `status` also updates `users.plan` in the **same `db.batch`**, so the two can never disagree.

Migration `worker/db/migrations/0003_billing_plan_interval.sql` adds the interval the webhook writes:

```sql
ALTER TABLE billing ADD COLUMN plan_interval TEXT;
```

`plan_interval` is `monthly`, `six_month`, `yearly`, or null when the price does not match one of those three.

---

## 5. API

| Method | Path | Gate | Behavior |
|---|---|---|---|
| POST | `/api/billing/checkout` | same origin + session + linked Sleeper | Body `{ plan }` is `monthly`, `six_month`, or `yearly` (400 `invalid_plan` otherwise). 409 `already_pro` if `plan = 'pro'`. Else get or create the Stripe customer, create a subscription Checkout Session for the price that matches the plan key, return `{ url }`. |
| POST | `/api/billing/portal` | same origin + session | 404 `no_billing` if no billing row. Else create a Customer Portal session, return `{ url }`. |
| POST | `/api/stripe/webhook` | Stripe signature only | Verify, sync, return 200. No origin check, no session. |
| GET | `/api/tools/lineup` | `withPro` | Phase D stub: `{ status: "coming_soon" }`. Phase E replaces the handler, not the gate. |

Missing Stripe config: every billing route returns 503 `billing_unavailable` ("Billing isn't available right now."), the same way sign-in handles a missing email key.

`GET /api/me` adds a `billing` summary (section 6, run D1 step 7).

---

## 6. Run D1: billing backend (7 steps)

1. **Config.** Add `stripe` to dependencies. Add a sibling of `worker/resend-secret.d.ts` declaring optional `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH` and `STRIPE_PRICE_YEARLY` on `Env`. In `worker/env.ts` add `readBillingEnv(env)` returning `{ secretKey, webhookSecret, prices } | null` (null if the secret, the webhook secret, or any of the three prices is blank), following `readAuthEnv`. `prices` maps `monthly`, `six_month`, and `yearly` to those secrets. Add the five names to `.dev.vars.example` and one row each to `docs/deployment/ENVIRONMENT_VARIABLES.md`. Nothing Stripe-related goes in `VITE_*`.
2. **Migration.** Add `0002_billing.sql` exactly as in section 4.
3. **Stripe module**, `worker/billing/stripe.ts`: `createStripe(secretKey)` (fetch HTTP client, pinned `apiVersion`) and `syncSubscription(db, stripe, subscriptionId, now)`. `syncSubscription` retrieves the subscription, finds the billing row by `customer` id (log and return if there is none), and in one `db.batch` updates the billing row (`stripe_subscription_id`, `status`, `current_period_end` from the item, `cancel_at_period_end`, `plan_interval`, `updated_at`) and sets `users.plan` to `pro` for `active`, `trialing`, and `past_due`, else `free`.
4. **Checkout**, `handleCheckout` in `worker/routes/billing.ts`. Order: `rejectCrossOrigin`, `readBillingEnv` (503), `requireSession`, then read JSON `{ plan }` with the plan-key enum (400 `invalid_plan` / "Choose a Pro plan." otherwise), 403 `sleeper_link_required` if no link (same body as My leagues), 409 `already_pro`. Get or create the customer: reuse `billing.stripe_customer_id` if present; otherwise `customers.create({ email, metadata: { user_id } })` and insert the billing row. Then `checkout.sessions.create` with `mode: "subscription"`, one line item of `prices[plan]`, `customer`, `client_reference_id: user.id`, `subscription_data.metadata.user_id`, `success_url: ${origin}/billing/success`, `cancel_url: ${origin}/tools/lineup`, where `origin` is `new URL(request.url).origin`. Return `{ url }` through `withSetCookie(..., session.setCookie, "private, no-store")`.
5. **Portal**, `handlePortal`: `rejectCrossOrigin`, config, `requireSession`, 404 `no_billing` if no customer, then `billingPortal.sessions.create({ customer, return_url: ${origin}/account })`. Return `{ url }` the same way.
6. **Webhook**, `handleStripeWebhook`: config, 400 if no `Stripe-Signature` header, read `await request.text()` (reject over 64 KB), `constructEventAsync` (400 on failure). Handle `checkout.session.completed` (if it has a `subscription`, call `syncSubscription`) and `customer.subscription.created`, `.updated`, `.deleted` (call `syncSubscription` with the event's subscription id). Ignore every other type with 200. If a D1 write throws, return 500 so Stripe retries. Never log the raw body or the signature.
7. **Gate, routing and `/api/me`.**
   - In `worker/auth/access.ts` add `requirePro` (runs `requireSession`, then 403 `{ error: "pro_required", message: "Pro is required for this tool." }` if `plan !== "pro"`) and `withPro`, a copy of `withSession` that uses `requirePro`.
   - Add `worker/routes/billingRouter.ts` (`routeBillingApi`, same shape as `routeAccountApi`, POST-only via `methodNotAllowed`) for the three billing paths, and call it in `worker/index.ts` right after `routeAccountApi`. Add the `/api/tools/lineup` GET stub wrapped in `withPro`.
   - In `resolveSession`, `LEFT JOIN billing b ON b.user_id = u.id` and add `billing: { status: "active" | "past_due" | "ended"; periodEnd: number | null; cancelAtPeriodEnd: boolean; interval: "monthly" | "six_month" | "yearly" | null } | null` to `MeResponse` in `shared/api/account.ts` and to `toMeResponse`. Map `active`/`trialing` to `active`, `past_due`/`unpaid` to `past_due`, anything else to `ended`, and no row or null status to `null`. Coerce unknown `plan_interval` strings to null. Update the `MeResponse` built in `handleSleeperLink` to carry `billing` through.

Commit per step, for example `feat(billing): add Stripe checkout session route`. Then run the checks once and push.

**Done when:** with Stripe test keys in `.dev.vars` and `stripe listen --forward-to localhost:<port>/api/stripe/webhook` running, a linked free user can POST checkout and get a Stripe URL, pay with test card `4242 4242 4242 4242`, and `/api/me` then shows `plan: "pro"` and a `billing` summary. `/api/tools/lineup` returns 200 for that user, 403 `pro_required` for a free user, and 401 signed out. Cancelling in the portal with "cancel immediately" returns the user to `free`. A webhook with a bad signature gets 400 and changes nothing.

---

## 7. Run D2: Pro screens (6 steps)

Build from the Designer's Phase D handoff (Fred attaches the mocks to this run). Reuse existing components and tokens. The PRO pill uses `--pro`.

1. **Client helpers**, `src/lib/api/billing.ts`: `startCheckout(plan)` and `openBillingPortal()`, each POSTs, then `window.location.assign(url)`. Checkout sends `{ plan }`. Map 409 `already_pro` to a refresh of `/api/me`, and anything else to a readable error for the button to show. `PRO_PLANS` in `shared/api/billing.ts` is the only place prices are written: yearly `$25/year` (`$2.08/mo`), six months `$15 every 6 months` (`$2.50/mo`), monthly `$2.99/month`.
2. **`ProGate` layout route**, `src/components/account/ProGate.tsx`, following `SessionGate`. It routes to the first missing step:
   - loading: `LoadingState`
   - signed out: the Phase C `SignInPrompt` pattern (stores the return path, then goes to `/sign-in`)
   - signed in, no Sleeper link: store the return path and link to `/link-sleeper`
   - linked and free: the paywall (PRO pill, heading, the three plans with yearly selected, one "Upgrade to Pro" button calling `startCheckout(selected)`)
   - Pro: `<Outlet />`

   In `router.tsx` wrap `tools/lineup` in `<Route element={<ProGate />}>`. `/tools` redirects to `/tools/lineup`. Phase C's return path already brings a brand-new user back to `/tools/lineup` after the link step, where they land on the paywall.
3. **No Tools overview.** Do not add a Tools page. The drawer Tools label and the Lineup row both open `/tools/lineup`.
4. **Confirming payment**, `src/pages/billing/ConfirmingPaymentPage.tsx` at `billing/success` under `RequireSignedIn`. Call `refresh()` from `useAuth` every 2 seconds for up to 30 seconds until `me.user.plan === "pro"`, showing "Confirming your payment" and "This usually takes a few seconds. You can stay on this page." As soon as the plan is Pro, `navigate("/tools/lineup", { replace: true })`. If the user is already Pro, redirect immediately. After 30 seconds without Pro: no spinner, only "Your payment went through. It can take a minute to show up. Refresh this page shortly." Stop polling on unmount.
5. **Account plan section.** Add a "Plan" section to `AccountPage` between Sleeper and Session:
   - free: "Free" plus a small "Upgrade to Pro" link to `/tools/lineup`, or `/link-sleeper` when Sleeper is not linked.
   - Pro: "Pro" and, when `billing.interval` is set, " · {plan name}" from `PRO_PLANS`, over "Renews {date}" or "Ends {date}" when cancelling, plus "Manage billing" (`openBillingPortal`).
   - `past_due`: "Payment failed. Update your card to keep Pro." plus "Manage billing". The user is still Pro.
   Format dates in local form such as "Oct 28, 2027".
6. **Badge and docs.** `PlanBadge` shows PRO in `--pro` (the free badge stays grey). Delete `LineupPlaceholderPage`'s "Phase E" heading copy (it stays the Lineup placeholder for Pro users until Phase E). Add one line to `docs/CURRENT_STATUS.md`: "Phase D adds Stripe Checkout, the Customer Portal and a verified webhook that sets `users.plan`. Lineup needs Pro (monthly, 6-month or yearly)."

Commit per step, then run the checks once and push.

**Done when:** at 375px and desktop, a signed-out visitor opening `/tools/lineup` goes through sign in, link Sleeper and the paywall, and after the test payment the confirming screen sends them to `/tools/lineup`. Account shows the correct plan line for free, Pro, cancelling and past-due (past-due can be triggered with test card `4000 0000 0000 0341` plus a portal retry, and the user stays Pro). The PRO badge appears in the sidebar account card and on Account.

---

## 8. Before launch (Phase F checklist, not Cursor)

- Fred creates the live product and the three prices (monthly $2.99, every 6 months $15, yearly $25) in Stripe live mode. Display copy already comes from `PRO_PLANS`.
- In each environment (staging, then production), set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH` and `STRIPE_PRICE_YEARLY` as Worker secrets. Apply `0002_billing.sql` and `0003_billing_plan_interval.sql` to that environment's D1.
- In the Stripe dashboard, add the webhook endpoint `https://<host>/api/stripe/webhook` with exactly these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Turn on the Customer Portal with cancel and payment-method update allowed.
- The staging pass runs the full path: email, link Sleeper, test card, Lineup, cancel.

---

## 9. Out of scope

Lineup logic (Phase E), trials, coupons, taxes, invoices UI, refunds, a separate pricing page, and any change to Phase C gates.

## 10. Handoff to Phase E

Phase E wraps the real Lineup routes in `withPro`, replaces the `/api/tools/lineup` stub handler, and puts `LineupPage` inside the existing `ProGate`.
