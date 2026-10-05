# Phase F: Free launch, Pro switch, and production deploy

**Repo:** `fredkamm/fantasy-stat-nerds`
**Branch:** `accounts-pro`. All work stays here. It merges to `main` only when this whole phase passes the smoke checklist. Fred does every git step.
**Date:** 2026-10-04
**Replaces:** `docs/plans/phases/PHASE_F_POLISH_DEPLOY.md` (2026-09-15). That file assumed a paid funnel (email → Sleeper → pay → Lineup) and is obsolete.
**Read first:** `docs/plans/CURSOR_MASTER_ACCOUNTS_PRO.md`, `docs/PROJECT_CONTEXT.md`, `docs/CURRENT_STATUS.md`, then this file.

---

## Why this phase changed (read this first)

On 10/3 Fred decided the five tools (Lineup, Injuries, Waivers, Gameday, Playoff Machine) **launch free behind sign-in**. A user needs a sign-in code and a linked Sleeper account, nothing else.

Pro billing (Stripe Checkout, Customer Portal, webhook, the three plans, the paywall, the Account Plan row, `/billing/success`) **stays in the code but sits behind one server-side switch**. The switch stays off until Sleeper gives written approval for commercial API use. Then Fred turns it on and today's paid behavior comes back unchanged.

So this phase has to:

1. Add the switch, with the off state hiding every Pro and billing surface (F1).
2. Get staging and production running: D1, Cloudflare Email Sending (F2).
3. Add Terms and Privacy pages (F3).
4. Make the docs match reality (F4).
5. Smoke-test on staging, then production, then merge (Fred).

**End state:** fantasystatnerds.com runs the `accounts-pro` code. Public history works without an account. Signed in plus Sleeper linked unlocks H2H, manager pages, My leagues, and all five tools for free. Nobody sees a price, a PRO badge, or an Upgrade button. Flipping one var brings Pro back.

---

## Recommended route (order)

1. **Day 1:** onboard `fantasystatnerds.com` for Cloudflare Email Sending (F2 step M3). DNS can take a few minutes.
2. **Run 1 → Run 2** (F1 server, then F1 client). This is the must-fix: without it the deployed site shows a paywall to everyone.
3. **Run 3** (F2 config: staging env, staging deploy script).
4. **F2 steps M1–M6 (Cursor runs the commands; Fred tests the sign-in code):** create staging D1, migrate, enable Email Sending, deploy staging, test a real sign-in code.
5. **Run 4** (F3 Terms and Privacy). Fred fills the placeholder text.
6. **Run 5** (F4 docs).
7. **Staging smoke (Fred) → Fred says "go production" → M7–M8 (Cursor) → Fred merges `accounts-pro` → `main` → production deploy (Cursor) → production smoke (Fred).**

Runs 4 and 5 don't depend on staging, so Fred can run them while DNS and staging are in progress.

### Who does what (Cursor: read this first)

Fred is handing you this whole file. **You run every terminal command in this plan**, including all `wrangler` and `npm run deploy*` commands. Fred doesn't run commands himself. Do the runs in order and stop at every **STOP** below. Before each command, say in one plain sentence what it does.

**Cursor does:**
- Runs 1–5 (code and docs).
- M1: create the staging D1, paste the `database_id` into `wrangler.jsonc`, apply the staging migrations, and run the table check.
- M2: `npm run deploy:staging`, then give Fred the staging URL.
- M3: `npx wrangler email sending enable fantasystatnerds.com`. One domain covers staging and production. There is no email API key.
- M5: confirm `DB`, `API_RATE_LIMIT`, and `HEAVY_RATE_LIMIT` from the deploy output.
- M6 support: run `npx wrangler tail fantasy-stat-nerds-staging` while Fred tests, and report any errors.
- M7 and the production deploy, **only after Fred says "go production"** in chat (see the STOP rules below). Email Sending is already enabled in M3.

**Never:** stage, commit, push, or merge. Fred handles git. Never run `npm run deploy` (production) from `accounts-pro`.

**STOP: wait for Fred at each of these, and tell him exactly what you need in plain words:**
- Before M2 (staging deploy): wait until Runs 1–3 are done and Fred says go.
- M3: if `wrangler email sending enable` opens a browser approval, Fred approves it.
- M6: Fred does the real sign-in code test on his phone (his inbox, his code, linking Sleeper). Tail the logs while he does it.
- Run 4: Fred fills in the `[FRED: …]` text in Terms and Privacy. Show him exactly where.
- Production: wait for Fred to say **"go production"**. Then do M7 (production D1 migrations). After Fred has merged `accounts-pro` into `main` and checked out `main`, confirm `git branch --show-current` prints `main` and run `npm run deploy`. Then tail `fantasy-stat-nerds` while Fred runs the production smoke test.

If a wrangler command fails because of auth, run `npx wrangler login` and tell Fred to approve it in the browser window that opens.

---

## What the code does today (verified on `accounts-pro`)

These are facts Cursor can rely on. Paths are repo-relative.

### Server gate

- `worker/auth/access.ts`
  - `requireSession(request, env, now)` returns `SessionUser | Response` (a 401 `auth_required` response that clears the cookie).
  - `withSession(request, env, handler)` runs the handler and appends `setCookie` with `private, no-store`.
  - `requirePro` (private) calls `requireSession`, then returns 403 `{ error: "pro_required" }` when `session.user.plan !== "pro"`.
  - `withPro(request, env, handler)` is the same shape as `withSession`, but uses `requirePro`.
- `worker/index.ts` wraps all five tool APIs in `withPro`: `/api/tools/lineup`, `/injuries`, `/waivers`, `/gameday`, `/playoff-machine`.
- **The Sleeper-link requirement is not in `withPro`.** It's in `worker/tools/handleTool.ts` → `handleLinkedTool`, which returns 403 `{ error: "sleeper_link_required" }` when `session.sleeperLink` is null. Leave that alone. It already gives "signed in + Sleeper linked" once the plan check is skipped.
- `worker/routes/billingRouter.ts` → `routeBillingApi` handles `POST /api/billing/checkout`, `POST /api/billing/portal`, and `POST /api/stripe/webhook`. `index.ts` calls it right after `routeAccountApi`. Unmatched `/api/*` paths fall through to a JSON 404 `{ error: "Not Found", path }` at the end of `handleRequest`.

### Env, secrets, config

- `worker/env.ts`
  - `readAuthEnv(env)`: `ENVIRONMENT === "development"` enables the dev link. Also reads `AUTH_EMAIL_FROM` (with a fallback default).
  - `readBillingEnv(env)` returns **null when any Stripe secret is missing**. Every billing handler then answers 503 `billing_unavailable`.
  - `readWorkerEnv(env)` throws only when `APP_NAME` is missing, and only `/api/health` calls it.
  - **Missing Stripe secrets can't crash anything.** The `stripe` SDK is imported, but `createStripe` only runs inside billing handlers after `readBillingEnv` succeeds.
- **There is no session secret.** Sessions are random tokens (`worker/auth/tokens.ts`) stored SHA-256 hashed in D1 (`sessions.id_hash`). The cookie is `fsn_session; HttpOnly; Secure; SameSite=Lax; Max-Age=30d` (`worker/auth/cookies.ts`).
- **The free launch has no email secret.** `deliverSignInEmail` (`worker/auth/email.ts`) calls the `EMAIL` binding. A missing binding or a failed send returns `{ ok: false }`, and `POST /api/auth/magic-link` answers 503 `email_unavailable`.
- Secret typings: `worker/stripe-secret.d.ts` declares the optional Stripe secrets on `Env`.
- `wrangler.jsonc` has a **single top-level environment, and it is production**:
  - `name: "fantasy-stat-nerds"`, custom domain route `fantasystatnerds.com`
  - `vars`: `APP_NAME`, `ENVIRONMENT: "production"`, `AUTH_EMAIL_FROM: "Fantasy Stat Nerds <signin@fantasystatnerds.com>"`
  - `ratelimits`: `API_RATE_LIMIT` (namespace `91001`, 60/60s) and `HEAVY_RATE_LIMIT` (`91002`, 20/60s)
  - `d1_databases`: binding `DB`, `database_name: "fsn-accounts"`, `database_id: "3046d967-a07d-4bc9-9cf1-eb745c775bc5"`, `migrations_dir: "worker/db/migrations"`
  - **No staging env.**
- `worker-configuration.d.ts` is generated by `npm run cf-typegen` (`wrangler types`) and committed. It types vars as string literals (`ENVIRONMENT: "production"`). That's why `readAuthEnv` widens with `const environment: string | undefined = env.ENVIRONMENT`. Any new var needs the same widening, or TS reports the comparison as having no overlap.
- `.dev.vars.example` contains `ENVIRONMENT=development` plus commented secrets. CI copies it to `.dev.vars` before e2e runs.
- Deploy scripts (`package.json`): `deploy` = `npm run build && wrangler deploy`, `deploy:preview` = `npm run build && wrangler versions upload`.
- Builds use `@cloudflare/vite-plugin`, which writes a *redirected* config into `dist/`. With this plugin the Cloudflare env is chosen **at build time** with `CLOUDFLARE_ENV`, not with `wrangler deploy --env`.
- `.gitignore` ignores `.env.*` except `.env.example`.

### `/api/me` and the client

- `shared/api/account.ts` → `MeResponse = { user: { id, email, plan }, sleeper, billing: BillingSummary | null, session: { expiresAt } }`.
- **`MeResponse` is built in two places:** `toMeResponse(session)` in `worker/auth/sessions.ts` (used by `handleMe`), and a hand-built literal inside `handleSleeperLink` in `worker/routes/accountMe.ts`. Any new field has to reach both. Better: make `handleSleeperLink` reuse `toMeResponse`.
- `/api/me` returns **401 when signed out** (`handleMe` → `authRequired`). Signed-out visitors never get a `MeResponse`.
- Client guard: `src/lib/api/account.ts` → `isMe`. State lives in `src/lib/auth/AuthProvider.tsx`; components read it through `useAuth()` → `{ status, me, refresh, signOut, clearLocal }`.

### Pro and billing surfaces in the UI (all of them)

| File | What it shows |
|---|---|
| `src/components/account/ProGate.tsx` | Route gate for `/tools/*`. Order: loading → `SignInPrompt` → "Link Sleeper to continue" card (copy: "Pro tools run on your Sleeper account.") → `ProPaywall` when `me.user.plan !== "pro"` → `<Outlet/>` |
| `src/components/account/ProPaywall.tsx` | Plans from `PRO_PLANS` (`shared/api/billing.ts`), "Upgrade to Pro" → `startCheckout` |
| `src/components/layout/shell/SidebarNav.tsx` | A `PRO` label (`text-(--pro)`) on each of the 5 tool links. Shown to everyone, signed in or not. This one component is both the desktop sidebar and the mobile drawer (`AppShell.tsx` renders it twice) |
| `src/components/layout/shell/AccountCard.tsx` | `<PlanBadge plan={me.user.plan}/>` and `aria-label="Account, {name}, Free plan / Pro plan"` |
| `src/components/layout/shell/SignedOutCard.tsx` | Copy: "Sign in to save leagues and unlock Pro tools." |
| `src/pages/account/AccountPage.tsx` | `PlanBadge` next to the name, plus the whole "Plan" `<section>`: Free + "Upgrade to Pro" link, or Pro/past-due + "Manage billing" → `openBillingPortal` |
| `src/pages/billing/ConfirmingPaymentPage.tsx` | `/billing/success` (inside `RequireSignedIn` in `src/app/router.tsx`). Polls `refresh()` until `plan === "pro"` |
| `src/components/layout/shell/shellPageTitle.ts` | `/billing/success` → "Pro" title. Harmless, leave it |

Not Pro-related, so don't touch: `upgrade: { label: "Upgrade" }` in `src/pages/tools/lineup/LineupBoard.tsx` is the *bench upgrade* reason badge.

### Tests that touch this

- `e2e/auth.spec.ts` (runs in CI, phone width) asserts `page.getByRole("link", { name: /Free plan/ })` in the drawer. That matches `AccountCard`'s aria-label. **Hiding the plan label when the switch is off breaks this assertion.** Run 2 updates that one line. It's an existing test being kept accurate, not a new test.
- Worker unit tests (`worker/routes/account.*.test.ts`) use `getPlatformProxy` on `wrangler.jsonc` (`worker/testing/d1Harness.ts`). None asserts the exact `MeResponse` shape, so adding a field is safe. There are no billing or `withPro` unit tests.

### Layout facts for F3

- **There is no footer.** The only persistent chrome is `SidebarNav`, which appears in both the desktop `<aside>` and the mobile drawer. Its bottom block is `<div className="mt-auto p-3">` holding `AccountCard`/`SignedOutCard`.
- `src/pages/account/SignInPage.tsx` renders `AuthScreen` → `EmailLinkForm`, with the string prop `finePrint="Browsing league history stays free without an account."`
- No `/terms` or `/privacy` page or route exists.

### Data the site stores (feeds the Privacy page)

From `worker/db/migrations/0001_init_auth.sql`, `0002_billing.sql`, `0003_billing_plan_interval.sql`:

- `users`: email (lowercased), plan, timestamps.
- `sessions`: hashed session id, user id, created/last seen/expires (30-day sliding).
- `magic_link_tokens`: hashed sign-in code, email, 15-minute expiry, cleaned up.
- `sleeper_links`: Sleeper user id, username, avatar id.
- `auth_rate_limits`: buckets `email:<sha256>` and `ip:<address>`, a 1-hour window, cleaned up.
- `billing`: Stripe customer and subscription ids, status, period end, interval. Only written when billing is on.
- Email goes out through Cloudflare Email Sending. Cloudflare Workers observability is enabled (`observability.enabled`).
- **There is no self-serve account deletion.** Deletion happens by request: `DELETE FROM users WHERE email = ?` cascades to `sessions`, `sleeper_links`, and `billing` (all `ON DELETE CASCADE`).

---

## Rules for every Cursor run (copy into each prompt)

- Work on `accounts-pro`. **Never stage, commit, push, or merge.** Fred handles git. Deploys and wrangler commands happen only where "Who does what" says.
- **No new tests.** Existing tests must keep passing. Updating an existing assertion is allowed only where this plan says so.
- Mobile-first: check 375px width first. Touch targets use the existing `min-h-touch` and `min-h-10` patterns.
- No tidy-up padding, no drive-by refactors, no dead or duplicated code. Delete what a change makes unused (`knip.json` exists, so unused exports will show up).
- **Don't delete any Stripe or billing code.** The switch hides it and nothing else.
- Use only existing UI pieces and tokens (`MainContainer`, `AuthScreen`, `Button`, `(--accent)`, `(--text-secondary)`, `(--border)`, `(--surface)`).
- When a change adds or renames a `wrangler.jsonc` var, run `npm run cf-typegen` and keep the regenerated `worker-configuration.d.ts`.
- **Then run lint, format:check, typecheck, test and build once at the end.** (`npm run lint && npm run format:check && npm run typecheck && npm run test && npm run build`)

---

## F1: The Pro switch

### Design (single source of truth)

- **One var:** `PRO_BILLING_ENABLED` in `wrangler.jsonc` `vars`, value `"false"`. Local dev can override it in `.dev.vars`.
- **One reader:** `isProBillingEnabled(env): boolean` in `worker/env.ts`. It returns true only when the trimmed value is exactly `"true"`. Unset, `"false"`, or anything else means off. No other file reads `env.PRO_BILLING_ENABLED`.
- **Server off:**
  - `withPro` becomes "signed in" (`requireSession`). `handleLinkedTool` still returns `sleeper_link_required`, so the net rule is signed in + Sleeper linked.
  - All three billing paths return the normal API 404.
  - `/api/me` reports `proBillingEnabled: false`.
- **Server on:** byte-for-byte today's behavior.
- **Client:** one boolean, `me.proBillingEnabled`, read straight off the `/me` payload. Every Pro/billing surface renders only when it's true. Signed-out visitors have no `me` (401), so **they never see Pro surfaces**. That's correct when off.
  - With the switch on, the one difference from today is that signed-out visitors no longer see the `PRO` labels in the sidebar. They still hit sign-in, then the paywall, as before.
  - If Fred later wants signed-out PRO labels back when on, that's a tiny public endpoint and belongs to the "parked" work, not this phase.

### Run 1: server switch (7 items)

**Context for Cursor:** Tools launch free behind sign-in, and Stripe stays dormant behind a flag. Change gating, not features.

1. **`wrangler.jsonc`:** add `"PRO_BILLING_ENABLED": "false"` to top-level `vars`, with a one-line comment: `// "true" turns Pro billing and the paywall back on. Keep "false" until Sleeper approves commercial use.` Then run `npm run cf-typegen`.
2. **`worker/env.ts`:** add `export function isProBillingEnabled(env: Env): boolean`. Widen first, as `readAuthEnv` does: `const raw: string | undefined = env.PRO_BILLING_ENABLED; return raw?.trim() === "true";`. Add a short doc comment that this is the only reader of the flag.
3. **`worker/auth/access.ts` → `requirePro`:** change the plan check to `if (isProBillingEnabled(env) && session.user.plan !== "pro")`. Keep the names `withPro`/`requirePro`. Update the doc comment on `withPro`: "Signed in. When Pro billing is enabled, also requires plan pro. Sleeper link is enforced by `handleLinkedTool`." Don't touch `withSession`.
4. **`worker/routes/billingRouter.ts` → `routeBillingApi`:** add `if (!isProBillingEnabled(env)) return null;` as the first line. All three paths then fall through to the existing JSON 404 in `index.ts`, so no new error shape. Leave `billing.ts` handlers untouched.
5. **`shared/api/account.ts`:** add `proBillingEnabled: boolean` to `MeResponse`.
6. **`worker/auth/sessions.ts` → `toMeResponse(session, proBillingEnabled: boolean)`:** set the field. In `worker/routes/accountMe.ts`:
   - `handleMe` passes `isProBillingEnabled(env)`.
   - **`handleSleeperLink` stops hand-building `MeResponse`.** It returns `toMeResponse({ ...session, sleeper: { userId: sleeper.user_id, username: canonical, avatar: sleeper.avatar } }, isProBillingEnabled(env))`. This removes the duplicate shape. Keep the `MeResponse` import only if it's still used.
   - Optionally tighten `isMe` in `src/lib/api/account.ts` to require `typeof value.proBillingEnabled === "boolean"`. Do it only if it stays a one-line change.
7. **`.dev.vars.example`:** add, under `ENVIRONMENT=development`:
   ```
   # Pro billing + paywall (off in production until Sleeper approves). Set to true to test the paid flow locally with Stripe test keys.
   # PRO_BILLING_ENABLED=true
   ```
   Leave it commented so local dev and CI match production (off).

**Done when:**
- Locally with the flag unset: a signed-in, linked free user gets 200 from `/api/tools/lineup`.
- A signed-in, unlinked user gets 403 `sleeper_link_required`.
- `POST /api/billing/checkout` returns 404.
- `/api/me` includes `"proBillingEnabled": false`.
- With `PRO_BILLING_ENABLED=true` in `.dev.vars`, all of the above returns to today's behavior (403 `pro_required` for free users).

Then run lint, format:check, typecheck, test and build once at the end.

### Run 2: client hides Pro when off (7 items)

**Context for Cursor:** `me.proBillingEnabled` now arrives from `/api/me` (Run 1). When it's false, the app must look like a free product: no prices, no PRO badges, no Upgrade, no billing page. When true, everything renders as it does today. Read the flag as `me.proBillingEnabled` at each use. Don't add a context, hook, or duplicate env var for it.

1. **`src/components/account/ProGate.tsx`:**
   - Change the paywall condition to `if (me.proBillingEnabled && me.user.plan !== "pro")`.
   - Change the link card copy "Pro tools run on your Sleeper account." to "Tools run on your Sleeper account." (correct in both modes).
   - Don't touch the signed-out or link-Sleeper branches.
2. **`src/components/layout/shell/SidebarNav.tsx`:**
   - Render the five `PRO` `<span>`s only when `signedIn && me.proBillingEnabled`. Compute `const showPro = Boolean(signedIn && me.proBillingEnabled)` once and reuse it.
   - Don't restructure the links. Keep `justify-between` so layout is unchanged when the label is absent.
3. **`src/components/layout/shell/AccountCard.tsx`:** when `me.proBillingEnabled` is false, don't render `PlanBadge`, and drop the plan from the aria-label (`Account, {name}`). When true, keep today's output (`Account, {name}, Free plan|Pro plan` + badge).
4. **`src/pages/account/AccountPage.tsx`:**
   - Render `PlanBadge` beside the name and the entire "Plan" `<section>` (including `billingError`) only when `me.proBillingEnabled`.
   - The billing state and handlers (`billingPending`, `onManage`, the `PRO_PLANS` lookup) stay. They're only used when the section renders, so they aren't dead code.
   - Sleeper, Session, and Sign out sections are unchanged.
5. **`src/pages/billing/ConfirmingPaymentPage.tsx`:**
   - If `me` exists and `!me.proBillingEnabled`, return `<Navigate to="/account" replace />` before any polling.
   - Put the check where it doesn't violate hook order: hooks first. Make sure the polling effect is skipped when off (e.g. include the flag in the effect's early return).
   - The route stays registered in `router.tsx`.
6. **`src/components/layout/shell/SignedOutCard.tsx`:** change the copy to "Sign in to save leagues and use the tools." (signed-out visitors can't know the flag, and this is true in both modes).
7. **`e2e/auth.spec.ts`:** change the single assertion `page.getByRole("link", { name: /Free plan/ })` to `page.getByRole("link", { name: /^Account, / })`. That matches `AccountCard` in both modes. Change nothing else in the file.

**Checks:** grep for every remaining Pro surface so nothing slips through:
`grep -rn "PlanBadge\|ProPaywall\|Upgrade to Pro\|Manage billing\|text-(--pro)\|PRO_PLANS\|startCheckout\|openBillingPortal" src`.
Every hit should either sit behind `me.proBillingEnabled` or only be reachable through a gated parent (`ProPaywall` is only rendered by `ProGate`; `PRO_PLANS` and `openBillingPortal` only by the gated Account section).

**Done when:**
- At 375px, signed in with the flag off: drawer has no PRO labels and no FREE badge; `/account` has no Plan row; `/tools/lineup` loads the tool (no paywall); `/billing/success` lands on `/account`.
- Flag on (`.dev.vars`): the old paywall, badges, and Plan row are all back.

Then run lint, format:check, typecheck, test and build once at the end.

---

## F2: Staging and production setup

Cursor writes the config in Run 3 and runs the setup commands below. Fred tests the sign-in code.

### Run 3: staging config (5 items)

**Context for Cursor:** Today the top-level `wrangler.jsonc` env *is* production, so a plain `npm run deploy` from `accounts-pro` would replace the live site. We need a separate staging Worker with its own D1 database, on `workers.dev`.

The Cloudflare Vite plugin picks the env at **build** time via `CLOUDFLARE_ENV`. `wrangler deploy --env` is rejected for redirected configs. In Wrangler envs, `vars`, `d1_databases`, `ratelimits`, and `routes` are **not inherited** and must be repeated.

1. **`wrangler.jsonc`:** add an `"env": { "staging": { ... } }` block containing:
   - `"workers_dev": true` and **no** `routes`
   - `vars`: `APP_NAME` (same), `"ENVIRONMENT": "staging"`, the same `AUTH_EMAIL_FROM`, `"PRO_BILLING_ENABLED": "false"`. `ENVIRONMENT` must **not** be `"development"`: that returns the sign-in code in the API response (`devCode`) and skips email.
   - `ratelimits`: the same two bindings with **new** namespace ids (`"91003"`, `"91004"`) so staging traffic doesn't share production counters.
   - `d1_databases`: binding `DB`, `database_name: "fsn-accounts-staging"`, `database_id: "<FRED_FILLS_AFTER_d1_create>"`, same `migrations_dir`.
   - A one-line comment above the block: "Staging Worker `fantasy-stat-nerds-staging` on workers.dev. Build with `npm run deploy:staging`."
2. **`.env.staging`** (new, committed, no secrets): one line, `CLOUDFLARE_ENV=staging`. In `.gitignore`, add `!.env.staging` next to `!.env.example` in **both** places `.env.*` is ignored.
3. **`package.json`:** add `"deploy:staging": "tsc -b && vite build --mode staging && wrangler deploy"`.
   - `--mode staging` loads `.env.staging`, which sets `CLOUDFLARE_ENV` for the plugin. This works the same on Windows and macOS with no extra dependency.
   - Leave `deploy` and `deploy:preview` unchanged (production).
4. Run `npm run cf-typegen` and keep the regenerated `worker-configuration.d.ts` (it now covers both envs). Confirm `isProBillingEnabled` and `readAuthEnv` still typecheck.
5. **`.dev.vars.example`:** no change unless Run 1 was skipped. Confirm the unit-test harness (`getPlatformProxy` on `wrangler.jsonc`, top-level env) still passes with the `env` block present.

**Done when:** `npm run build` (production) succeeds and its generated `dist/**/wrangler.json` has `name: "fantasy-stat-nerds"`. Also run a local `npx vite build --mode staging` and check the generated config shows `fantasy-stat-nerds-staging` with the staging D1 binding. Clean up `dist/` afterwards with a normal `npm run build`.

Then run lint, format:check, typecheck, test and build once at the end.

### Setup steps (Cursor runs the commands)

Cursor runs these from the repo root on `accounts-pro`, following the STOP rules in "Who does what". M3 is the only step done entirely by Fred, in the dashboards.

**Wrangler tip:** after any `vite build`, Wrangler commands may pick up the redirected `dist/` config and reject `--env`. For `d1` and `secret` commands, always pass `-c wrangler.jsonc` explicitly, as below.

**M1. Staging D1.**
- `npx wrangler d1 create fsn-accounts-staging`, then paste the printed `database_id` into `env.staging.d1_databases[0].database_id`.
- `npx wrangler d1 migrations apply fsn-accounts-staging --remote --env staging -c wrangler.jsonc`. This applies `0001_init_auth`, `0002_billing`, and `0003_billing_plan_interval`.
- Check: `npx wrangler d1 execute fsn-accounts-staging --remote --env staging -c wrangler.jsonc --command "SELECT name FROM sqlite_master WHERE type='table'"` should list `users, sessions, magic_link_tokens, sleeper_links, auth_rate_limits, billing`, plus `d1_migrations`.

**M2. First staging deploy:** `npm run deploy:staging`. Note the URL `https://fantasy-stat-nerds-staging.<subdomain>.workers.dev`.

**M3. Email Sending (one domain, both Workers):**
- `npx wrangler email sending enable fantasystatnerds.com`. This adds the SPF and DKIM records in Cloudflare DNS.
- From address: `Fantasy Stat Nerds <signin@fantasystatnerds.com>` (already `AUTH_EMAIL_FROM`). No mailbox is needed for sending.

**M4. No email secret.** There is no session secret and no email API key. The `EMAIL` binding is config.
- **Don't** set Stripe secrets. With the switch off, billing routes 404 before reading them. Even with the switch on, missing Stripe secrets only cause 503 on billing routes.

**M5. Bindings:** nothing to create by hand. After deploy, confirm the staging Worker → Settings → Bindings shows `API_RATE_LIMIT`, `HEAVY_RATE_LIMIT`, `DB`, and `EMAIL`.

**M6. Real sign-in code test on staging:**
- Request a code to a real inbox. It should arrive from `signin@fantasystatnerds.com` and land in the inbox, not spam (check Gmail "Show original" for SPF/DKIM/DMARC pass).
- Enter the code and finish sign-in. Link Sleeper. Open all five tools.
- `npx wrangler tail fantasy-stat-nerds-staging` shows no errors.
- If email fails: the API returns 503 `email_unavailable`. Check Cloudflare Email Sending for the domain.

**M7. Production D1** (do this right before the merge, not earlier):
- `fsn-accounts` already exists. Its id is in `wrangler.jsonc` and the runbook says remote migrations are unapplied.
- Confirm it's empty: `npx wrangler d1 migrations list fsn-accounts --remote -c wrangler.jsonc` should show 0001–0003 pending.
- Apply: `npx wrangler d1 migrations apply fsn-accounts --remote -c wrangler.jsonc`. This applies `0001` through `0005`, including `0004_email_daily_cap` and `0005_sign_in_code`. This is safe while the current `main` is live, because today's production code doesn't read these tables.

**M8. Production email:** nothing else to set. Email Sending was enabled on the domain in M3, and the production Worker has the same `EMAIL` binding.

**Don't run `npm run deploy` from `accounts-pro`.** Production deploys from `main` after the merge (see the smoke checklist).

---

## F3: Terms and Privacy

### Run 4: static legal pages (6 items)

**Context for Cursor:** The site now collects emails and links Sleeper accounts, so it needs Terms and Privacy pages. Fred writes the final wording. Cursor builds the pages with clearly marked placeholders and accurate facts about what the code stores.

There is no footer. `SidebarNav` (desktop sidebar + mobile drawer) is the persistent chrome, and the sign-in screen is the consent point.

1. **`src/pages/legal/LegalPage.tsx`:** one shared layout, `({ title, updated, children })`.
   - Uses `MainContainer className="max-w-2xl px-4 py-6"` and calls `useDocumentTitle(formatPageTitle(title))`.
   - Renders `h1` (`font-display text-2xl font-semibold tracking-tight`), an "Updated {updated}" line in `text-(--text-secondary)`, then `children`.
   - Readable prose at 375px: `text-sm leading-relaxed`, `h2` section headings, `ul` lists. No new CSS.
2. **`src/pages/legal/TermsPage.tsx`:** sections with `[FRED: …]` placeholders:
   - Who we are and contact (`[FRED: contact email]`)
   - The service: free tools and league history for Sleeper users
   - **Not affiliated with or endorsed by Sleeper**
   - Data comes from Sleeper's public API and may be wrong or late; no warranty; use at your own risk
   - Acceptable use: no scraping or abuse; rate limits apply
   - Accounts: one per email; we may suspend abuse
   - Paid plans: `[FRED: placeholder, not offered yet]`
   - Changes to the terms
   - Governing law `[FRED: state]`
3. **`src/pages/legal/PrivacyPage.tsx`:** sections with placeholders, plus these facts stated plainly:
   - **What we collect:**
     - Email address, used only to send sign-in codes. Sent by Cloudflare.
     - Linked Sleeper username, Sleeper user ID, and avatar, used to find your leagues.
     - One sign-in cookie (`fsn_session`, HttpOnly, about 30 days) that keeps you signed in. It's strictly necessary, and there are no ad or analytics cookies.
     - IP address and hashed email for about 1 hour, for sign-in rate limiting.
     - Standard Cloudflare request logs.
   - **What we don't collect:** passwords (there are none), Sleeper credentials, payment data while paid plans are off (`[FRED: update when Stripe is live]`).
   - **Sleeper data:** league data is read live from Sleeper's public API and isn't stored as a history database.
   - **Retention and deletion:** email `[FRED: contact]` to delete your account; deletion removes your email, sessions, and Sleeper link.
   - Processors: Cloudflare (hosting, database, sign-in email), `[FRED: Stripe when live]`.
   - Children: not for under-13s.
   - Changes and contact.
4. **`src/app/router.tsx`:** add `<Route path="terms" element={<TermsPage />} />` and `<Route path="privacy" element={<PrivacyPage />} />` inside `AppShell`, outside every gate. In `src/components/layout/shell/shellPageTitle.ts`, map `/terms` → "Terms" and `/privacy` → "Privacy".
5. **`src/components/layout/shell/SidebarNav.tsx`:** in the bottom `mt-auto p-3` block, under the account or signed-out card, add one small row: `Terms · Privacy`, as two `NavLink`s with `onClick={onNavigate}` so the drawer closes, styled `text-xs text-(--text-secondary)`. Use a 40px-tall row (`min-h-10`) so each link is tappable on mobile. This one change covers desktop and drawer.
6. **`src/pages/account/SignInPage.tsx`:** under `EmailLinkForm` (inside `AuthScreen` children), add a centered `text-xs text-(--text-secondary)` line: "By continuing you agree to the [Terms] and [Privacy Policy]." Use react-router `Link`s with underline or accent color. Keep the existing `finePrint` string. Don't change `EmailLinkForm`'s props.

**Done when:** at 375px, `/terms` and `/privacy` load signed out with no horizontal overflow, the drawer shows both links and closes on tap, and the sign-in screen shows the agreement line.

Then run lint, format:check, typecheck, test and build once at the end.

**Fred:** replace every `[FRED: …]` before the production deploy. `grep -rn "\[FRED:" src` must return nothing at merge time.

---

## F4: Docs

### Run 5: make the docs match reality (7 items)

**Context for Cursor:** Several docs still describe a paid funnel, "no database", or "no auth". Update them to match F1–F3. Keep edits factual and short. Don't rewrite sections that are still true.

1. **`docs/CURRENT_STATUS.md`:**
   - Current phase: "Phase F — free launch + deploy".
   - Working features: tools free behind sign-in + Sleeper link; Pro billing built but **off** behind `PRO_BILLING_ENABLED`; Terms/Privacy.
   - Add "Parked until Sleeper approval" (one line, pointing to this phase file).
   - Point "Exact first task" at this file.
   - List all five tools (it currently names only Lineup).
2. **`docs/OPERATIONS_RUNBOOK.md`:** add these sections:
   - **Environments:** production `fantasy-stat-nerds` on fantasystatnerds.com; staging `fantasy-stat-nerds-staging` on workers.dev.
   - **Deploy:** staging `npm run deploy:staging`; production `npm run deploy` from `main` only.
   - **D1 migrations:** list/apply commands for both envs, with `-c wrangler.jsonc`; always staging first.
   - **Secrets list:** no email secret. Parked `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH`, `STRIPE_PRICE_YEARLY`.
   - **Flip the Pro switch:** edit `PRO_BILLING_ENABLED` in `wrangler.jsonc` (per env) → deploy. Turning it off hides UI and 404s billing; existing D1 `plan`/`billing` rows are kept.
   - **Delete an account on request:** `npx wrangler d1 execute fsn-accounts --remote -c wrangler.jsonc --command "DELETE FROM users WHERE email = '<lowercased email>'"`. Cascades to sessions, sleeper_links, billing.
   - **Email troubleshooting:** 503 `email_unavailable` → check Cloudflare Email Sending for the domain.
   - Remove the "Remote migrations stay unapplied until the accounts release" line.
3. **`docs/deployment/ENVIRONMENT_VARIABLES.md`:**
   - Add `PRO_BILLING_ENABLED` (default `"false"`; `"true"` enables paywall + billing routes).
   - Add the staging env and its separate D1 plus rate-limit namespaces.
   - Mark the Stripe secrets "parked; not needed while the switch is off".
   - Replace "Do not apply `--remote` until the accounts release" with the real migrate steps.
   - Note that `ENVIRONMENT` must never be `development` on a deployed Worker.
4. **`docs/deployment/PRODUCTION_DEPLOYMENT.md`:**
   - Remove "There is no application database and no migration step".
   - Add the D1 migrate-before-deploy step, Cloudflare Email Sending, staging-first flow, and a verify list (sign-in email arrives, tools load for a linked account).
5. **`docs/plans/README.md`:**
   - Point the Phase F row at `phases/PHASE_F_FREE_LAUNCH_DEPLOY.md`. Fred adds this file there and deletes `PHASE_F_POLISH_DEPLOY.md`. If the old file is still present when the run starts, delete it.
   - In `docs/plans/CURSOR_MASTER_ACCOUNTS_PRO.md`, add a 2-line status banner under the title: "10/3 decision: tools launch free behind sign-in; Pro is built but behind `PRO_BILLING_ENABLED` until Sleeper approves commercial use. See phases/PHASE_F_FREE_LAUNCH_DEPLOY.md." Don't rewrite the matrix.
6. **`docs/RELEASE_CHECKLIST.md`:** update the stale "User accounts" and "Application database" rows to Complete (sign-in code, D1 accounts only, ADR-011), and add one row: "Tools (5) — Complete — free behind sign-in".
7. **`docs/decisions/ADR-012-free-launch-pro-switch.md`** (new, short, same format as ADR-011):
   - Context: Sleeper commercial approval is pending.
   - Decision: free tools behind sign-in + link; `PRO_BILLING_ENABLED` server flag; `/api/me` exposes `proBillingEnabled`; Stripe code kept.
   - Consequences: signed-out visitors never see Pro labels; turning it back on is a config flip.

Then run lint, format:check, typecheck, test and build once at the end.

---

## Smoke checklist (Fred)

### A. Staging (`https://fantasy-stat-nerds-staging.<subdomain>.workers.dev`, phone first, then desktop)

1. Signed out: home search → user → league → Overview / Seasons / Portfolio all load. No "PRO" anywhere in the drawer.
2. Signed out: H2H and manager pages show the sneak peek + sign-in prompt. `/tools/lineup` shows "Sign in to view more".
3. Sign in with a real email. The email arrives in the inbox from `signin@fantasystatnerds.com`. The code signs you in on the same phone.
4. `/tools/lineup` before linking shows "Link Sleeper to continue". Link Sleeper → My leagues lists your leagues.
5. All five tools load data: Lineup, Injuries, Waivers, Gameday, Playoff Machine. No paywall, no prices.
6. Account page: avatar, email, Sleeper row, Session, Sign out. **No Plan row, no FREE/PRO badge.**
7. Direct URL `/billing/success` lands on `/account`. `curl -X POST <staging>/api/billing/checkout` returns 404.
8. `/terms` and `/privacy` load signed out. Drawer links work. The sign-in screen shows the agreement line.
9. Sign out → the gates come back. Reusing the old code shows "This code no longer works. Send a new one."
10. Rate limit: 4 code requests to one email within an hour → the fourth shows the rate-limit notice.
11. `npx wrangler tail fantasy-stat-nerds-staging` shows no 500s during all of the above.

### B. Merge and production

1. All `[FRED: …]` placeholders are filled. CI is green on `accounts-pro`.
2. M7 (production D1 migrations) is done. Email Sending is already enabled on the domain.
3. Fred says "go production", Cursor does M7 and M8, then `npx wrangler secret put TURNSTILE_SECRET_KEY -c wrangler.jsonc` (no `--env`). Fred merges `accounts-pro` → `main` and checks out `main`, then Cursor runs `npm run deploy`.
4. Repeat checklist A on `https://fantasystatnerds.com`, at least items 1, 3, 5, 6, 7, and 8.
5. If anything is badly broken, Fred tells Cursor to run `npx wrangler rollback` (see `docs/deployment/ROLLBACK.md`). D1 tables can stay, because the old code ignores them.

---

## Parked until Sleeper approval (don't do in this phase)

When Sleeper's written commercial approval arrives:

1. **Stripe live mode:** activate the account (business details, bank). Recreate the product with **3 live prices**: $2.99/month, $15/6 months, $25/year. Configure the live Customer Portal (cancel, update card, switch plans).
2. **Live webhook endpoint:** `https://fantasystatnerds.com/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
3. **Stripe Tax:** decide on registration and enable automatic tax if needed. That probably means a small code change: `automatic_tax` on Checkout in `worker/routes/billing.ts` `handleCheckout`. Plan it then.
4. **Secrets:** `npx wrangler secret put` for `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH`, `STRIPE_PRICE_YEARLY` (staging gets test-mode values first).
5. **Flip `PRO_BILLING_ENABLED` to `"true"`:** staging first, run a test-mode checkout end to end, then production.
6. **Pro UI comes back automatically:** paywall, PRO labels (signed in), plan badge, Plan row, `/billing/success`. Before flipping, decide which tools stay free and which become Pro (today `withPro` gates all five together), and whether signed-out visitors should see PRO labels (needs a small public flag endpoint). Update the Terms "Paid plans" and Privacy "payment data / Stripe" placeholders.

**Sleeper follow-up timing:**
- About 1 week after the original request email with no reply: send one short follow-up on the same thread.
- About week 3 with still no reply: reach out to **Jordan Gropper on LinkedIn**, briefly, linking the live free site.
- Log dates in `docs/CURRENT_STATUS.md` under Unresolved decisions.

---

## Out of scope

New tools; tool-level free/Pro split; account self-deletion UI; analytics; KV cache work; Vitest major bump; any change to public history routes.
