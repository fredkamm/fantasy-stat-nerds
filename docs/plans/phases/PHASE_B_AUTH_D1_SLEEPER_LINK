# Phase B: Auth + D1 + Sleeper link

**Repo:** `fredkamm/fantasy-stat-nerds`
**Branch:** `accounts-pro` only (never `main`)
**Prepared by:** FSN Head Dev
**Date:** 2026-09-28 (replaces the 2026-09-15 version)
**Depends on:** Phase A shell on `accounts-pro` (head `486dfd8` or newer)
**Design source (locked 2026-09-28):** `active/pro/PHASE_B_SCREENS_HANDOFF.md` + frames in `active/pro/phase-b/` (`1-signin` … `9-account`, `base.css`). The older `PREMIUM_*` packs in `active/pro/` came before the 2026-09-28 nav rule. Use them for background only; where they differ from `phase-b/`, `phase-b/` wins.

---

## 1. End goal and end state

**Product goal.** A free account is a magic-link session **plus** a linked Sleeper username. Phase C uses it to unlock gated history, and Phase D/E require it before Pro. Public history (Home search, Overview, Leaguemates, Seasons, Portfolio) keeps working with no account, both signed out and signed in.

**When Phase B is done, on `accounts-pro`:**

1. Cloudflare D1 is bound as `DB` and holds accounts data only: users, sessions, magic-link tokens, Sleeper links, and send-link rate-limit counters. No league/matchup history goes in D1.
2. A visitor enters an email, receives a single-use sign-in link that expires in exactly 15 minutes, opens it on the same device, and gets a 30-day sliding session in an HttpOnly cookie backed by a D1 session row.
3. A new user goes straight to **Step 2 of 2: Link your Sleeper account**. The username is checked against the Sleeper API, the user confirms the match, and the link is saved. There is one Sleeper username per account, and it can be changed later from the Account page.
4. `/my-leagues` lists the linked user's leagues. When no Sleeper account is linked, it shows the "Link Sleeper to see your leagues" prompt instead.
5. The sidebar/drawer reflects auth state:
   - Signed in: Home, My leagues (up to 3 leagues + "+N more"), Tools, and an account card with name + FREE badge that links to `/account`.
   - Signed out: the Phase A signed-out card.
   - League section links stay out of the sidebar.
6. `/account` shows identity, the plan badge, the linked Sleeper account with **Change**, the 30-day session note, and **Sign out**.
7. Every security rule in section 7 has a test. Unit, UI, and a 375px Playwright sign-in e2e run in CI. All of these checks pass: lint, format:check, typecheck, test:unit, build, e2e.
8. Phase B adds no gating, no paywall, no Stripe, and no Lineup logic.

---

## 2. Context: what exists after Phase A (verified at `486dfd8`)

### Branch and release model
- All Phase A–F work happens on `accounts-pro`. `main` is the deployed site.
- There is exactly one PR from `accounts-pro` to `main`, opened only after A–F are complete and a staging Worker with its own D1 has passed a full check.
- The master plan's "one phase per PR/session" line is superseded by this model: the unit of work is one phase, split into small commits, on the same branch.
- Phase A follow-ups still open are tracked separately (LeagueSectionTabs underline/focus clipping, blank header on load/error, and similar). Keep them out of Phase B commits.

### Frontend shell (do not restructure)
- `src/app/router.tsx`:
  - `BrowserRouter` → `<Route element={<AppShell />}>` with these children: index `HomePage`, `sign-in` (`SignInPlaceholderPage`), `tools` (`ToolsPage`), `tools/lineup` (`LineupPlaceholderPage`), `users/:userId`, `leagues/:leagueId` (`LeagueShell` + section children), `technical-status`.
- `src/components/layout/AppShell.tsx`:
  - Wraps content in `LeagueChromeProvider`.
  - Mobile drawer: `role="dialog" aria-modal`, `aria-label="Menu"`, id from `useId`, focus trap, closes on Escape, width `w-[min(18rem,88vw)]`.
  - Desktop `<aside>`: `w-64 hidden md:block`.
  - Header `min-h-13`. League routes show `LeagueChromeHeader`; other routes show `shellPageTitle(pathname)`.
- `src/components/layout/shell/SidebarNav.tsx` is app-level only:
  - Brand link.
  - `nav aria-label="Primary"` with Home and Tools (`SidebarLink`, `isHomeNavActive` / `isToolsNavActive`).
  - `nav aria-label="Tools"` with Lineup + PRO (`text-(--warning)`) and a `SOON_TOOLS` list of disabled items.
  - Signed-out card: "Not signed in" / "Sign in to save leagues and unlock Pro tools." / **Sign in** → `/sign-in`.
  - Props: `{ onNavigate? }`.
  - Tests: `SidebarNav.test.tsx`.
- League sections render **only** in `LeagueSectionTabs` under `LeagueChromeHeader`. League chrome data comes from `shell/leagueChrome.ts` (`useLeagueChrome`, `useSetLeagueChrome`, type `LeagueChrome { leagueId, name, leagueType, totalRosters, avatarUrl, firstSeason }`).
- `shell/shellPageTitle.ts` (+ test) maps pathnames to top-bar titles:
  - `/` Home, `/sign-in` Sign in, `/tools/lineup` Lineup, `/tools` Tools, `/users` Leagues, `/technical-status` Status.
  - `/leagues/*` → `null` (the league header takes over).
- Reusable pieces:
  - UI components: `Button` (primary/secondary/ghost/danger, `min-h-touch`), `TextInput` (label, hint, error with `role="alert"`), `Badge`, `IconWell`, `EmptyState`, `ErrorState`, `LoadingState`, `Card`.
  - League lists: `components/discovery/LeaguesPanel` + `LeagueDiscoveryCard`.
  - Helpers: `layout/leagueIdentity.ts` (`leagueInitials`, `leagueMetaLine`), `lib/format/count` (`countLabel`), `lib/cn`, `lib/seo/useDocumentTitle` + `formatPageTitle`.
- Client API pattern: `src/lib/api/discovery.ts`, with `parseApiJson(response, guard)` built on `readResponseJson` (`readJson.ts`) and `DiscoveryApiError(code, message, status)`. `fetchDiscoveryByUsername` / `fetchDiscoveryByUserId` already exist.
- Providers follow the `src/lib/league/` split: `LeagueSummaryProvider.tsx` + `leagueSummaryContextObject.ts` + `useLeagueSummary.ts`.
- Tokens (`src/styles/globals.css`):
  - Colors: `--background #0b0f16`, `--surface #121a24`, `--surface-elevated #1a2431`, `--text-primary #e6edf5`, `--text-secondary #93a1b3`, `--border #243141`, `--accent #45c7b8`, `--accent-soft`, `--accent-contrast #06121a`, `--warning #e0b155` / `--warning-soft`, `--danger #f3736a` / `--danger-soft`, `--focus-ring`.
  - Sizes: `--spacing-touch` 44px (`min-h-touch`), radius `rounded-md` 10px, `rounded-lg` 14px.
  - Form controls are forced to 16px so iOS does not zoom on focus.

### Worker
- `worker/index.ts`:
  - `handleRequest` runs `enforceApiRateLimits` first, then dispatches with an inline `url.pathname.match(...)` per route.
  - GET-only routes use `methodNotAllowedUnlessGet(request)`.
  - Every response goes through `withSecurityHeaders` (API CSP on `/api/*`).
  - Unknown `/api/*` → 404 JSON.
- `worker/routes/jsonResponse.ts`:
  - `json(data, status = 200, cacheable = false)`: default `Cache-Control: no-store`.
  - `invalidInput(message)`: 400 `{ error: "invalid_input", message }`.
  - `sleeperErrorResponse(error)`: maps `not_found` 404, `rate_limit` 429, `validation` 502, `unavailable` 503, `invalid_input` 400.
- `worker/routes/leagueHandler.ts`: `requireSleeperId`, `requireLeagueSeason`, `cachedSleeperJson`, `uncachedSleeperJson(load, onError?)`. `load` receives a `SleeperClient`.
- `worker/discovery/service.ts`:
  - `discoverByUsername(client, username)`.
  - `discoverByUserId(client, userId, { enrichParticipation? })`: current NFL season leagues, or previous-season fallback, sorted.
- Validation and types: `shared/validation/username.ts` (`validateSleeperUsername`), `shared/sleeper/display.ts` (`sleeperAvatarUrl`), `shared/api/discovery.ts` (`PublicApiError { error, message }`, `DiscoveryResponse`).
- `worker/http/rateLimit.ts`:
  - Workers Rate Limiting bindings `API_RATE_LIMIT` (60/min per IP) and `HEAVY_RATE_LIMIT` (20/min).
  - `clientIp(request)` (CF-Connecting-IP → X-Forwarded-For → "unknown").
  - These bindings only support 10s/60s windows, so they cannot express per-hour limits. That is why send-link limits live in D1 (section 5).
- `worker/env.ts`: `readWorkerEnv(env)` reads `APP_NAME`.
- `Env` is generated into `worker-configuration.d.ts` by `npm run cf-typegen` (`wrangler types`).
- `wrangler.jsonc`:
  - `main: worker/index.ts`, `compatibility_date 2026-08-11`, `nodejs_compat`, SPA assets, custom domain `fantasystatnerds.com`.
  - `vars.APP_NAME`, `ratelimits` for the two bindings above.
  - No D1 yet.
- `.dev.vars.example` has placeholders only.

### Tooling and CI
- `package.json` scripts: `lint`, `format:check`, `typecheck` (`tsc -b`), `test:unit` (`vitest run`), `test:e2e` (`playwright test`), `build`, `deploy`, `cf-typegen`.
- `vitest.config.ts`: jsdom, includes `src/**/*.test.{ts,tsx}`, `worker/**/*.test.ts`, `shared/**/*.test.ts`, setup `src/test/setup.ts`.
- `tsconfig.worker.json` excludes `worker/**/*.test.ts` from typecheck.
- `playwright.config.ts`:
  - `testDir ./e2e`; one `chromium` Desktop Chrome project.
  - `webServer: npm run dev -- --host 127.0.0.1 --port 3000`. This is Vite + `@cloudflare/vite-plugin`, so the Worker, local bindings, and `.dev.vars` run locally.
  - `e2e/smoke.spec.ts` mocks APIs with `page.route`.
- `.github/workflows/ci.yml` (Node 22): `npm ci`, lint, format:check, typecheck, test:unit, build. **No e2e step yet**; Phase B adds it (section 11).
- `knip.json` exists, but knip is not a devDependency and not in CI. Phase B does not add it. Keep code knip-clean anyway: no unused exports, files, or deps.

---

## 3. Locked decisions (2026-09-28)

| Topic | Decision |
|---|---|
| Branch | All work on `accounts-pro`. One final PR to `main` after A–F + staging Worker pass. |
| Nav | Mobile-first, same nav model at every width. The sidebar/drawer is app-level only: Home, My leagues, Tools (Lineup PRO + Soon), account card. League sections live only in `LeagueSectionTabs`. The sidebar is never the only way to reach a league. |
| Sign-in method | Email magic link. No passwords, no OAuth, no Sleeper OAuth. |
| Link lifetime | Exactly **15 minutes**, **single use**. Only a SHA-256 **hash** of the token is stored. |
| Session | **30 days, sliding** (renewed on activity). Server-side row in D1. Cookie `fsn_session`: `HttpOnly; Secure; SameSite=Lax; Path=/`. Logout deletes the row. |
| Send-link rate limit | **5 per email per hour** and **20 per IP per hour** (fixed 1-hour windows), D1 counter table (section 5). |
| Enumeration | Check-email, expired-link, and too-many responses and copy are identical whether or not the email has an account. Never "welcome back" or "no account found". |
| Dev link | Link printed to the Worker console **only** when `ENVIRONMENT === "development"`. Never in staging or production. |
| Email provider | Resend over `fetch` (no SDK). `RESEND_API_KEY` is a Wrangler secret, never in code or `wrangler.jsonc`. Domain verification waits until pre-launch (Phase F). |
| Free account | Email + linked Sleeper = 2 steps ("Step 1 of 2", "Step 2 of 2"). Linking is required right after first sign-in. |
| Sleeper link | One username per account. Validated against the Sleeper API before saving. Changed from Account via the same link step. **No unlink** in B. |
| Plan | `users.plan` exists, defaults to `'free'`, no paywall logic. |
| Out of scope | Gates (C), Stripe/Pro (D), Lineup (E), polish/runbook/domain email (F). |

---

## 4. Scope

### In scope
- D1 binding, migration `0001`, local and remote apply docs, staging D1 plan.
- Worker endpoints in section 6, security rules in section 7, and tests for each rule.
- Screens from the handoff:
  1. Sign in (Step 1 of 2)
  2. Check your email
  3. Link Sleeper (Step 2 of 2)
  4. My leagues, unlinked state and full list
  5. Signed-in drawer (mobile)
  6. Signed-in sidebar (desktop)
  7. Link expired/used
  8. Too many requests
  9. Account page (**pending Fred's OK**; build it, but keep it in its own commits so it can be dropped or reshaped)
- The `/sign-in/verify` landing route that consumes the link (a loading state, not a designed frame).
- Sidebar changes in section 9.
- Replacing `SignInPlaceholderPage`.
- The minimal `ToolsPage` change: hide its **Sign in** button when signed in.
- Docs: ADR for accounts, env var names, runbook entries for D1/secrets.

### Out of scope (do not start)
- Requiring a session or link on H2H, Playoffs, Drafts, manager pages, or their APIs. No `requireSession` / `requireLinkedSleeper` guards on history routes, and no `returnTo` round-trips. All of that is Phase C.
- Stripe, Checkout, webhooks, Pro entitlements, billing UI, PRO badge logic beyond the existing static label (Phase D).
- Lineup checker (Phase E).
- Unlinking Sleeper, deleting accounts, email change, the privacy page, production email domain, scheduled cleanup (Phase F if wanted).
- Changing public assemble/cache behavior, the league header, or `LeagueSectionTabs`.
- League section links in the sidebar. Showing the league context card from the old `PREMIUM_SHELL_NAV_HANDOFF` in the sidebar.

---

## 5. Data model (D1)

### Setup
- Database: `fsn-accounts` (production), later `fsn-accounts-staging` (staging).
- Binding: `DB`.
- Migrations: `worker/db/migrations/`, numbered by Wrangler (`0001_init_auth.sql`). Keep migrations small, and never edit an applied migration; add a new one.
- Timestamps are `INTEGER` Unix epoch **milliseconds** (`Date.now()`).
- IDs are `TEXT`.
- All queries use `prepare(...).bind(...)`, with no string-built SQL.
- D1 enforces foreign keys, so use `ON DELETE CASCADE` where noted.

### `worker/db/migrations/0001_init_auth.sql`

```sql
CREATE TABLE users (
  id          TEXT PRIMARY KEY,                    -- crypto.randomUUID()
  email       TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  plan        TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE sessions (
  id_hash       TEXT PRIMARY KEY,                  -- SHA-256 hex of the cookie token
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    INTEGER NOT NULL,
  last_seen_at  INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL
);
CREATE INDEX sessions_user_id ON sessions(user_id);
CREATE INDEX sessions_expires_at ON sessions(expires_at);

CREATE TABLE magic_link_tokens (
  token_hash   TEXT PRIMARY KEY,                   -- SHA-256 hex of the emailed token
  email        TEXT NOT NULL CHECK (email = lower(email)),
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,                   -- created_at + 15 * 60 * 1000
  consumed_at  INTEGER                             -- NULL until used
);
CREATE INDEX magic_link_tokens_email ON magic_link_tokens(email);
CREATE INDEX magic_link_tokens_expires_at ON magic_link_tokens(expires_at);

CREATE TABLE sleeper_links (
  user_id           TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sleeper_user_id   TEXT NOT NULL,
  sleeper_username  TEXT NOT NULL,
  sleeper_avatar    TEXT,                          -- Sleeper avatar id at link time; display only
  linked_at         INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);
CREATE INDEX sleeper_links_sleeper_user_id ON sleeper_links(sleeper_user_id);

CREATE TABLE auth_rate_limits (
  bucket        TEXT PRIMARY KEY,                  -- 'email:<sha256(email)>' or 'ip:<ip>'
  window_start  INTEGER NOT NULL,
  count         INTEGER NOT NULL
);
```

### Notes on the model
- **Magic-link tokens are keyed by email, not user.** Sending a link does not create or look up a user. The user row is created (or found) only when a valid link is consumed. This makes the send path identical for new and existing emails, in timing as well as response, and avoids junk accounts from typos.
- **`sessions.id_hash`.** The cookie carries a random 32-byte token, and D1 stores only its hash. A leaked D1 read therefore cannot be replayed as a session. This is a deliberate tightening of the old "store only session id" line.
- **`sleeper_links.user_id` is the PK.** That enforces one Sleeper account per FSN account. `sleeper_user_id` is indexed but **not unique** across accounts. Linking proves no ownership (Sleeper has no OAuth), so a unique constraint would let anyone squat someone else's username. See open questions.
- **`users.plan`** is the only plan field in B. Phase D adds its own Stripe columns/table (customer, subscription, status, current_period_end) and sets `plan`. The old doc's `entitlements` stub is dropped from B so D can shape it once.
- **No league or matchup data in D1.** Leagues are always fetched live from Sleeper for the linked `sleeper_user_id`.
- **Cleanup is opportunistic** (no Cron in B):
  - The send-link path deletes `magic_link_tokens` with `expires_at < now` and `auth_rate_limits` rows with `window_start < now - 1h`.
  - Session resolution deletes the row it finds expired.
  - Each cleanup is a single bounded `DELETE`.

### Rate-limit algorithm (fixed 1-hour window per bucket)
- For each request to send a link, take **both** buckets in one `DB.batch`: `email:<sha256(normalizedEmail)>` (limit 5) and `ip:<clientIp(request)>` (limit 20).
- Per bucket:

  ```sql
  INSERT INTO auth_rate_limits (bucket, window_start, count) VALUES (?1, ?2, 1)
  ON CONFLICT(bucket) DO UPDATE SET
    count        = CASE WHEN window_start <= ?3 THEN 1 ELSE count + 1 END,
    window_start = CASE WHEN window_start <= ?3 THEN excluded.window_start ELSE window_start END
  RETURNING count, window_start;
  ```

  Here `?2 = now` and `?3 = now - 3_600_000`.
- The request is denied if either bucket's `count` is over its limit. `retryAfterSeconds = ceil((window_start + 3_600_000 - now) / 1000)` for the bucket that tripped (the larger value if both did).
- Denied attempts still count, so hammering does not reset anything.
- Constants live in one place: `SEND_LINK_LIMITS = { perEmail: 5, perIp: 20, windowMs: 3_600_000 }`.
- The existing global `API_RATE_LIMIT` (60/min/IP) still applies in front of this.

---

## 6. Worker endpoints

### Common rules
- All bodies and responses are JSON, and all use the existing `json()` / `invalidInput()` from `worker/routes/jsonResponse.ts`. They are `no-store` by default; never pass `cacheable`.
- Errors use the existing `PublicApiError` shape `{ error, message }` with lowercase snake_case codes, matching the codebase (`invalid_input`, `rate_limit`, `not_found`, ...).
- Request bodies are parsed with Zod (already a dependency). Bad or oversized JSON → `invalidInput(...)`. Reject bodies over 4 KB.
- Mutating methods (POST/PUT) under `/api/auth/*` and `/api/me/*` must pass the same-origin check (section 7). Failure → 403 `{ error: "forbidden_origin" }`.
- Methods: generalize `methodNotAllowedUnlessGet` into one helper (e.g. `methodNotAllowed(request, ...allowed)` in `jsonResponse.ts`) and use it for both old and new routes. Do not add a second copy.
- Routing: add `worker/routes/accountRouter.ts` exporting `routeAccountApi(request, env, url): Promise<Response | null>`. It matches `/api/auth/*` and `/api/me*`, and `handleRequest` calls it after `enforceApiRateLimits` and before the discovery matches. This keeps `index.ts` from growing by ~60 lines while leaving the existing inline pattern alone.
- Session resolution may produce a renewed cookie (section 7). Any authenticated handler that gets one appends it with `response.headers.append("Set-Cookie", ...)`.

### Endpoint table

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/magic-link` | none | `{ email }` | **202** `{ ok: true }`. In development only, the body also has `devLink` (section 7). | 400 `invalid_input` ("Enter a valid email address.")<br>403 `forbidden_origin`<br>429 `rate_limit` + `Retry-After`<br>503 `email_unavailable` |
| POST | `/api/auth/verify` | none | `{ token }` | **200** `{ next: "/link-sleeper" \| "/my-leagues" }` + `Set-Cookie` session | 403 `forbidden_origin`<br>410 `link_invalid` (unknown, expired, used, or malformed; one response) |
| POST | `/api/auth/logout` | cookie optional | none | **204**, deletes the session row if present, sends a clearing cookie | 403 `forbidden_origin` |
| GET | `/api/me` | session | none | **200** `MeResponse` | 401 `auth_required` (+ clearing cookie if a stale cookie was sent) |
| PUT | `/api/me/sleeper-link` | session | `{ username }` | **200** `MeResponse` (with the new link) | 400 `invalid_input`<br>401 `auth_required`<br>403 `forbidden_origin`<br>404 `not_found` ("We couldn't find that Sleeper username.")<br>429/502/503 via `sleeperErrorResponse` |
| GET | `/api/me/leagues` | session + link | none | **200** `DiscoveryResponse` for the linked `sleeper_user_id` | 401 `auth_required`<br>403 `sleeper_link_required`<br>Sleeper errors via `sleeperErrorResponse` |

### Endpoint details

**POST `/api/auth/magic-link`**
1. Check same-origin, then parse `{ email }`.
2. Normalize with `shared/validation/email.ts` (`validateEmail`: trim, lowercase, max 254, one `@`, a dot in the domain). Invalid → 400. This happens before counting, and its outcome does not depend on whether an account exists.
3. Take the rate-limit buckets (section 5). If over → 429 with body `{ error: "rate_limit", message: "Too many link requests. Try again in about an hour." }`, headers `Retry-After: <seconds>` and `Cache-Control: no-store`.
4. Opportunistic cleanup.
5. Invalidate older unconsumed tokens for this email (`UPDATE ... SET consumed_at = now WHERE email = ? AND consumed_at IS NULL`), so the newest link wins.
6. Create a token (32 random bytes, base64url) and insert its hash with `expires_at = now + 15 min`.
7. Build the link as `${new URL(request.url).origin}/sign-in/verify#token=<token>`. The fragment keeps the token out of server logs, analytics, and `Referer`.
8. Deliver:
   - Development: `console.log` the link and include `devLink` in the body.
   - Otherwise: Resend `POST https://api.resend.com/emails` with `Authorization: Bearer ${RESEND_API_KEY}`, from `AUTH_EMAIL_FROM`.
9. Return 202 `{ ok: true }`.

Delivery failures and the enumeration rule:
- If Resend fails or the key is missing outside development → 503 `{ error: "email_unavailable", message: "We couldn't send the email. Try again later." }`. This does not depend on the account either.
- The email is the same for everyone:
  - Subject: "Your Fantasy Stat Nerds sign-in link".
  - Body: a one-line intro, a button/link "Sign in to Fantasy Stat Nerds", "This link works once and expires in 15 minutes.", and "If you didn't ask for this, ignore this email."
  - Plain text + minimal HTML. No "welcome" or "welcome back" variants.

**POST `/api/auth/verify`**

The SPA route `/sign-in/verify` posts the token here. The old doc's `GET /api/auth/callback` is replaced so that email link scanners and prefetchers cannot burn the single-use token with a GET, and so the consuming call can be origin-checked.

Steps:
1. Validate the token shape (43-char base64url). Anything else → 410.
2. Consume atomically:

   ```sql
   UPDATE magic_link_tokens SET consumed_at = ?now
   WHERE token_hash = ?h AND consumed_at IS NULL AND expires_at > ?now
   RETURNING email
   ```

   No row → 410 `{ error: "link_invalid", message: "This link no longer works." }`. The response is the same for expired, used, and unknown tokens.
3. Find or create the user: `INSERT INTO users ... ON CONFLICT(email) DO NOTHING`, then `SELECT`.
4. Create a session (section 7) and set the cookie.
5. `next` is `/my-leagues` if a `sleeper_links` row exists, else `/link-sleeper`.

**GET `/api/me`**

Resolve the session, then return:

```ts
type MeResponse = {
  user: { id: string; email: string; plan: "free" | "pro" };
  sleeper: { userId: string; username: string; avatarUrl: string | null } | null;
  session: { expiresAt: number };
};
```

`avatarUrl` comes from `sleeperAvatarUrl(sleeper_avatar, "thumb")`. The response never includes token or session hashes.

**PUT `/api/me/sleeper-link`**
1. Resolve the session.
2. Check the body with `validateSleeperUsername`.
3. Call `uncachedSleeperJson(async (client) => ...)`. Inside, `client.getUser(username)` validates the user against Sleeper.
4. Upsert `sleeper_links` with Sleeper's canonical `user_id`, `username`, and `avatar`. Keep `linked_at` on update and set `updated_at`.
5. Return `MeResponse`.
6. Sleeper errors map through `sleeperErrorResponse`, so `not_found` → 404. Never create placeholder IDs.
7. The same endpoint handles first link and Change.

**GET `/api/me/leagues`**

Resolve the session and link. Then `uncachedSleeperJson((client) => discoverByUserId(client, link.sleeper_user_id))` **without** `enrichParticipation`, since it runs on every signed-in app load and the sidebar only needs names and avatars. The response type is the existing `DiscoveryResponse`; do not add a new DTO.

### Shared contracts
- `shared/api/account.ts`: `MeResponse`, `SendLinkRequest`, `VerifyRequest`, `VerifyResponse`, `SleeperLinkRequest`, and the error code literals `auth_required`, `sleeper_link_required`, `link_invalid`, `email_unavailable`, `forbidden_origin`.
- The Worker and SPA both import from here. Do not duplicate them.

---

## 7. Security requirements

Each rule has a test (section 11).

1. **Token hash only.**
   - Magic-link and session tokens are 32 bytes from `crypto.getRandomValues`, encoded base64url.
   - D1 stores `SHA-256(token)` as hex via `crypto.subtle.digest`. Raw tokens never touch D1 or logs. The one exception is the development console line.
   - One module, `worker/auth/tokens.ts` (`createToken()`, `hashToken(token)`), serves both uses.
2. **Single use.** Consumption is the single conditional `UPDATE ... RETURNING` above, so two concurrent verifies cannot both succeed. Sending a new link invalidates older unconsumed ones for that email.
3. **Expiry.** `MAGIC_LINK_TTL_MS = 15 * 60 * 1000`, exactly. The check is `expires_at > now` in SQL. The UI copy "15 minutes" comes from the same constant, exported through `shared/api/account.ts`, so copy and TTL cannot drift.
4. **Sessions: 30 days, sliding.**
   - `SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000`.
   - `resolveSession(request, env, now)`:
     - Reads the `fsn_session` cookie, hashes it, and loads the row + user.
     - If the row is expired, deletes it and returns null.
     - If `now - last_seen_at > 24h`, updates `last_seen_at = now` and `expires_at = now + SESSION_TTL_MS`, and returns a renewed `Set-Cookie` with the same token and a fresh `Max-Age`.
     - Renewal writes are throttled to once per 24h per session so reads stay cheap.
   - Any authenticated request counts as activity. `/api/me` runs on every app load, so active users never expire.
5. **Cookie flags.** Built in one place, `worker/auth/cookies.ts`:
   - Set: `fsn_session=<token>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`.
   - Clear: same attributes with an empty value and `Max-Age=0`.
   - No `Domain` attribute.
   - Keep `Secure` in dev too; Chrome accepts Secure cookies on `localhost`/`127.0.0.1`. If the e2e browser drops it on `127.0.0.1`, switch Playwright's `baseURL` host to `localhost`. Do not remove `Secure`.
6. **Logout** deletes the D1 session row and clears the cookie. Other devices' sessions are untouched. "Sign out everywhere" is not in B.
7. **Rate limit** send-link at 5/email/hour and 20/IP/hour (section 5). Verify is not separately limited: tokens are 256-bit, and the global `API_RATE_LIMIT` applies.
8. **Enumeration safe.**
   - The send path never reads `users`. For any valid email, the 202 body, headers (except `Date`), and email template are byte-identical whether or not the email has an account. The same holds for 429 and 503.
   - Verify failures are one 410 response.
   - The SPA copy on check-email, expired, and too-many screens does not branch on any server field.
9. **Dev-only console link.**
   - `readAuthEnv(env)` in `worker/env.ts` returns `{ isDevelopment: env.ENVIRONMENT === "development", resendApiKey, emailFrom }`.
   - `wrangler.jsonc` sets `ENVIRONMENT: "production"`, `.dev.vars` sets `ENVIRONMENT=development`, and a missing or unknown value counts as production.
   - Only `isDevelopment` logs the link and adds `devLink`. Staging uses `"staging"` and sends real email.
10. **Secrets.**
    - `RESEND_API_KEY` is set only via `wrangler secret put` (prod/staging) or `.dev.vars` (local, optional). It never appears in code, `wrangler.jsonc`, the client bundle, or logs.
    - No `VITE_*` auth variables.
11. **CSRF.**
    - `SameSite=Lax` blocks cross-site POST/PUT cookies.
    - As a second layer, `worker/http/sameOrigin.ts` requires the `Origin` header to equal `new URL(request.url).origin` on POST/PUT under `/api/auth/*` and `/api/me/*`. Missing or mismatched → 403.
    - No CSRF token is needed with both in place.
12. **Queries.** All D1 access uses bound parameters. Emails are lowercased before storage and comparison.
13. **Headers.**
    - All new routes already get `withSecurityHeaders` (nosniff, DENY framing, API CSP) from `index.ts`, and all auth responses are `no-store`.
    - `/sign-in/verify` strips the fragment with `history.replaceState` before doing anything else.
14. **Logging.** Never log emails, tokens, or cookie values outside the development link line. Log error class names only.

---

## 8. Frontend: routes, state, screens

### Routes (add under the existing `AppShell` route in `src/app/router.tsx`)

| Path | Page (in `src/pages/account/`) | Access |
|---|---|---|
| `/sign-in` | `SignInPage` (replaces `SignInPlaceholderPage`, which is deleted) | public; signed-in → redirect `/my-leagues` |
| `/sign-in/check-email` | `CheckEmailPage` | public |
| `/sign-in/verify` | `VerifySignInPage` | public |
| `/sign-in/expired` | `LinkExpiredPage` | public |
| `/link-sleeper` | `LinkSleeperPage` | signed in |
| `/my-leagues` | `MyLeaguesPage` | signed in |
| `/account` | `AccountPage` | signed in |

- "Signed in" routes use a small `RequireSignedIn` layout route (`src/components/account/RequireSignedIn.tsx`):
  - `LoadingState` while auth loads.
  - `<Navigate to="/sign-in" replace />` when signed out.
  - `<Outlet />` otherwise.
- This protects only account pages. It adds no `returnTo` and does not touch history routes; that is Phase C.
- `shellPageTitle.ts` gains:
  - `/sign-in/*` → "Sign in" (already covered by the `/sign-in` prefix; add a test for the sub-paths).
  - `/link-sleeper` → "Link Sleeper".
  - `/my-leagues` → "My leagues".
  - `/account` → "Account".
- Top-bar titles in the mocks: Sign in (frames 1, 2, 7, 8), Link Sleeper (3), My leagues (4).
- Document titles via `useDocumentTitle(formatPageTitle(...))`, same pattern as the existing pages.

### Client state and API
- **Refactor first:** move `parseApiJson` and the error class out of `src/lib/api/discovery.ts` into `src/lib/api/parseApiJson.ts`. Rename the class to `ApiError` only if all call sites change in the same commit. Discovery and the new clients both import it, so nothing gets copied.
- `src/lib/api/account.ts`: `sendMagicLink(email)`, `verifyMagicLink(token)`, `logout()`, `fetchMe()` (returns `null` on 401), `saveSleeperLink(username)`, `fetchMyLeagues()`.
  - All use `fetch` with same-origin credentials (the default) and `Content-Type: application/json` on bodies.
  - On 429, the error carries `retryAfterSeconds` parsed from `Retry-After`.
- `src/lib/auth/` follows the `src/lib/league/` split:
  - `authContextObject.ts` + `AuthProvider.tsx` + `useAuth.ts`. The value is `{ status: "loading" | "signedOut" | "signedIn", me, refresh, signOut }`, and the provider calls `fetchMe()` on mount.
  - `MyLeaguesProvider.tsx` + `myLeaguesContextObject.ts` + `useMyLeagues.ts`. It fetches `/api/me/leagues` once when `me.sleeper` is set and refetches after the link changes. The sidebar, My leagues page, and Account page share it, so there is no double fetching.
  - Mount both inside `AppShell` next to `LeagueChromeProvider`.
- `src/lib/auth/signInEmail.ts` remembers the last email typed on this device in `sessionStorage` (key `fsn.signInEmail`), for check-email display and expired-link prefill. The server never returns an email for a token.

### Shared account components (`src/components/account/`)
Each is a small single-purpose file:
- `AuthScreen.tsx`: the centered column (`max-w-md`, padding `px-5 py-7`, matching `.wrap 28px 20px`), optional step label, h1, sub, children. Used by frames 1, 2, 3, 7, and 8, so the layout is written once.
- `EmailLinkForm.tsx`:
  - Email `TextInput` (`type="email"`, `autoComplete="email"`, `inputMode="email"`), primary submit button, and a rate-limit notice slot.
  - Props: `ctaLabel`, `initialEmail`, `onSent(email)`.
  - Used by Sign in ("Email me a link") and Link expired ("Email me a new link").
- `RateLimitNotice.tsx`: the amber notice from frame 8.
- `SleeperUsernameForm.tsx`:
  - Username field → lookup → `SleeperMatchCard` → save.
  - Used by the Link Sleeper page, the My leagues unlinked state, and Change from Account. The handoff calls these "same link action as step 2".
- `SleeperMatchCard.tsx`: the found-user confirmation.
- `PlanBadge.tsx`: the FREE pill. Build on `Badge` if its props allow the outlined look; otherwise make one small component, not two.
- `RequireSignedIn.tsx` (above).
- Avatars: reuse `components/league/ManagerAvatar` (Sleeper avatar with initials fallback) if its props fit the 30/34/48px sizes. Do not write a second avatar-with-fallback component.

### Screens (copy is exact; sizes from `phase-b/*.html` and `base.css`, mapped to tokens)

Shared mapping from the mocks:

| Mock | Code |
|---|---|
| `.step` 11px/700, letter-spacing .1em, uppercase, `#6b7a8d` | `text-[11px] font-bold tracking-widest uppercase text-(--text-secondary)` (no token for `#6b7a8d`; do not add one in B) |
| `.h2` 22px/800 | `text-[22px] font-extrabold` (page `h1`) |
| `.sub` 14px, `--text-secondary`, line-height 1.45 | `text-sm leading-[1.45] text-(--text-secondary)` |
| `.field` 46px, radius 10, surface bg, 15px text | `TextInput` with `min-h-[46px] rounded-md`. **Keep the 16px font**: the global rule stops iOS zoom and wins over the mock's 15px. |
| Field focus: accent border + 3px ring `rgb(69 199 184 / .12)` | `focus:border-(--accent) focus:ring-3 focus:ring-(--accent-soft)`. The global `:focus-visible` outline must stay visible. |
| `.cta` 46px, radius 10, accent bg, 15px/800 | `Button variant="primary"` + `min-h-[46px] w-full font-extrabold`. The mock's text color `#06201d` maps to `--accent-contrast`. |
| `.ghost` 44px, radius 10, border, 14px/700 | `Button variant="secondary"` (`min-h-touch`), `w-full font-bold` |
| `.fine` 12px, `#6b7a8d` | `text-xs text-(--text-secondary)` |
| Icon tile 52px, radius 14, accent-soft bg | `IconWell` tone `accent` (or `warning` for the clock) with a size variant `lg` (52px, `rounded-lg`) added to `IconWell`, not a new component |

**1. Sign in** (`/sign-in`, frame 1)
- Step label "Step 1 of 2".
- h1 "What's your email?"
- Sub "We'll send you a sign-in link. No password needed."
- Email field; CTA "Email me a link".
- Fine print under the form: "Browsing league history stays free without an account."
- On 202: save the email to sessionStorage, then `navigate("/sign-in/check-email", { state: { email } })`.
- In development, if the response has `devLink`, nothing in the UI shows it. The e2e reads it from the network response.
- While submitting, disable the button and set `aria-busy`.

**2. Check your email** (`/sign-in/check-email`, frame 2)
- 52px accent icon tile with a mail icon.
- h1 "Check your email"
- Body: "We sent a link to **{email}**. Open it on this device to finish signing in. It expires in 15 minutes." The "15" comes from `MAGIC_LINK_TTL_MS`.
- Ghost button "Resend link": calls the same endpoint.
  - Success: a polite live-region line "We sent a new link."
  - 429: `RateLimitNotice` under the button; the button stays disabled until `Retry-After` passes.
- Centered text link "Use a different email" → `/sign-in` with an empty field (clears the stored email).
- If there is no email in state or storage (direct visit), redirect to `/sign-in`.

**3. Link Sleeper** (`/link-sleeper`, frame 3)
- Step label "Step 2 of 2", shown only when `me.sleeper` is null (first link).
- h1 "Link your Sleeper account"
- Sub "We use it to find your leagues. We only read public Sleeper data."
- Username field (placeholder "Sleeper username", `autoCapitalize="none"`, `autoCorrect="off"`).
- Flow:
  1. The user submits the username. Before a match, the button reads "Find my leagues", the same label as frame 4 (see open questions).
  2. The client validates with `validateSleeperUsername`, then previews with the existing `fetchDiscoveryByUsername`. No new preview endpoint.
  3. On a match, `SleeperMatchCard` appears:
     - 34px round avatar, username (bold), "{n} leagues found" via `countLabel`, where n = `leagues.length`.
     - Card border `rgb(69 199 184 / .35)` → `border-(--accent)/35`, `bg-(--surface)`, `rounded-md`.
     - The CTA becomes "That's me, link it", which calls `PUT /api/me/sleeper-link`, then `refresh()`.
     - Link "Not you? Try another username" clears the match and refocuses the field.
  4. Not found: field error "We couldn't find that Sleeper username." Other errors use the existing Sleeper error message.
- After saving: first link → `/my-leagues`; Change (already linked) → `/account`.

**4. My leagues** (`/my-leagues`, frame 4 + full list)
- **Unlinked:**
  - Centered 52px accent tile with a link icon.
  - h2 at 19px: "Link Sleeper to see your leagues"
  - Sub "Add your Sleeper username once and your leagues show up here and in the menu."
  - `SleeperUsernameForm` with placeholder "Sleeper username" and CTA "Find my leagues". After saving it stays on `/my-leagues`.
- **Linked:**
  - Page h1 "My leagues".
  - The existing `LeaguesPanel` (type filter + sort + `LeagueDiscoveryCard`), fed from `useMyLeagues()`.
  - `LoadingState` / `ErrorState` (with retry) for loading and failure. Its empty state is already handled.
- This page is the full list; the sidebar list is only a shortcut.

**5/6. Signed-in drawer and desktop sidebar** (frames 5, 6). See section 9.

**7. Link expired or used** (`/sign-in/expired`, frame 7)
- 52px tile with a clock icon.
- h1 "This link no longer works"
- Body "Sign-in links work once and expire after 15 minutes. Enter your email and we'll send a fresh one."
- `EmailLinkForm` prefilled from sessionStorage if present; CTA "Email me a new link".
- On 202 → check-email. On 429 → `RateLimitNotice`.

**8. Too many requests** (frame 8, any `EmailLinkForm`)
- The screen stays in place. The notice sits under the field: "Too many link requests. Try again in about an hour."
- Styling:
  - `rounded-md px-3.5 py-3 text-[13px] text-(--warning) bg-(--warning-soft) border border-(--warning)/35`.
  - The mock uses `rgba(245,176,65,…)` and text `#f5c26b`; map them to the `--warning` tokens.
  - `role="status"`.
- The CTA is disabled (`disabled:opacity-45`, a class override on `Button`) until `retryAfterSeconds` elapses. A timer re-enables it, and the notice clears then.
- No countdown text is shown.
- The copy is identical for every email.

**Verify landing** (`/sign-in/verify`, screen 10)
1. Read `#token=` in a `useState` initializer. A missing or malformed token navigates to `/sign-in/expired` with no request.
2. An effect calls `history.replaceState(null, "", "/sign-in/verify")` so the token leaves the address bar. Keep it in `sessionStorage` (`fsn.verifyToken`) so a reload before tapping still has it. Loading the page does not POST.
3. `AuthScreen`: `IconWell` Mail, accent, `lg`. h1 "You're almost in". Sub "Tap below to finish signing in on this device." Primary button "Sign in to Fantasy Stat Nerds" (`min-h-11.5 w-full font-extrabold`). Fine print "This link works once and expires {MAGIC_LINK_TTL_MINUTES} minutes after it was sent." (`text-xs text-(--text-secondary)`). No email on this screen.
4. The tap POSTs `/api/auth/verify` once. While that is in flight the button is disabled, `aria-busy`, and shows a spinning `Loader2`. There is no module-level in-flight map.
5. 200 → `await refresh()` then `navigate(next, { replace: true })`.
6. 410 → `/sign-in/expired`. Any other error shows `role="alert"` and the button enables again.

**9. Account** (`/account`, frame 9; **pending Fred's OK**)
- Page padding `px-4 py-5`.
- Identity row:
  - 48px round avatar: Sleeper avatar, or the initial on the gradient fallback.
  - Name at 18px/800: Sleeper username, or the email local-part when unlinked.
  - Email at 13px, `--text-secondary`.
  - `PlanBadge` "FREE".
- Group label "Sleeper": 11px/800, tracking .08em, uppercase, `--text-secondary`. Group box is `rounded-[12px] border bg-(--surface)`, rows `p-3.5`, row dividers `border-t`.
  - Linked: username (600), "{n} leagues linked" (13px muted, n from `useMyLeagues`), and a "Change" link on the right (accent, 14px/700) → `/link-sleeper`.
  - Unlinked: "Not linked" with a "Link" action → `/link-sleeper`.
- Group "Session": "This device" / "Stays signed in for 30 days" (the 30 comes from `SESSION_TTL_MS`).
- "Sign out": full-width outlined button, 44px, `rounded-md`, `border-(--border)`, text `text-(--danger)` (the mock's `#e8837a` maps to `--danger`).
  - Calls `signOut()`: `POST /api/auth/logout`, clears auth and my-leagues state, then `navigate("/")`.

### Other page touches
- `ToolsPage`: when `status === "signedIn"`, hide the **Sign in** link. Everything else stays until Phase D.
- `HomePage`, league pages, `LeagueChromeHeader`, `LeagueSectionTabs`: no changes.

---

## 9. Sidebar and drawer changes

`SidebarNav` renders in both the desktop `<aside>` and the mobile drawer, so one change covers both. Split it before it grows:
- `shell/SignedOutCard.tsx`: the existing signed-out card, extracted unchanged.
- `shell/AccountCard.tsx`: the signed-in card, linking to `/account`.
- `shell/MyLeaguesNav.tsx`: the "My leagues" item + mini list.
- `shell/myLeaguesNavItems.ts`: a pure function `pickSidebarLeagues(leagues, currentLeagueId, max = 3) → { shown, moreCount }`, unit tested.
- `SidebarNav.tsx` composes these and chooses the card by `useAuth().status`. `onNavigate` is passed through so drawer links close the drawer.

### Final structure

**Signed in:**
- Brand
- Primary nav:
  - Home
  - **My leagues** → `/my-leagues`, with the mini list under it when linked:
    - Up to 3 league rows, each a `NavLink` to `/leagues/:leagueSeasonId`.
    - "+N more" → `/my-leagues`, only when N > 0.
  - Tools, with the existing Lineup PRO and Soon items (unchanged).
- Spacer
- Account card

**Unlinked:** "My leagues" still shows and goes to the unlinked page; no mini list.

**Signed out:** Home, Tools, and the signed-out card, exactly as Phase A. No My leagues item, since it needs an account (see open questions).

**Loading:** keep the card area at its signed-out height, with no flash of the signed-out card. Render nothing in the card slot until auth resolves.

### Mini list rules
- **Order:** the order returned by `/api/me/leagues` (season desc, then name).
- **Current league:** if it is in the list but outside the first 3, it replaces the third row so the highlight is always visible. "Current" means the route's `useLeagueChrome()?.leagueId` equals the card's `leagueSeasonId`. `NavLink`'s active state (not `end`) matches `/leagues/:id/*`.
- **Row look** (frame 5):
  - 20px tile, `rounded-sm` (6px). League avatar if `avatarUrl`, else `leagueInitials(name)` on `bg-(--surface-elevated)`.
  - Name at 12.5px (`text-[12.5px]`), weight 600, truncated, color `--text-secondary`.
  - Indented under "My leagues" like the Tools sub-items.
  - Active row: `bg-(--surface) text-(--text-primary)` + `aria-current="page"` (NavLink default).
  - Each row still gets a 44px hit area via padding (`min-h-touch` or an equivalent), even though the mock rows are tighter.
- **"+N more":** 12px, `--text-secondary` (the mock's `#6b7a8d` has no token), same indent.

### Account card (frame 5)
- Bordered `rounded-md bg-(--surface) p-3` link to `/account`.
- 30px round avatar.
- Name at 12.5px bold, truncated.
- "Account" at 11px, `--text-secondary`.
- FREE pill on the right: 10px/800, `rounded-full`, border `--border`, text `--text-secondary`.
- Accessible name: "Account, {name}, Free plan".

### Widths
Keep the existing widths: `w-64` desktop, `w-[min(18rem,88vw)]` drawer. The mock's 232px/292px are illustrative. Keep the existing sidebar background.

### Guardrails
- No league section links (Overview, Leaguemates, H2H, ...) anywhere in the sidebar.
- No league context card in the sidebar.
- Every league in the mini list is also reachable from `/my-leagues` and from Home search.

---

## 10. Fred's manual setup

Run these from the repo root on `accounts-pro`. Values in `<>` come from command output.

1. **Log in and create the production D1:**

   ```sh
   npx wrangler login
   npx wrangler d1 create fsn-accounts
   ```

   Copy the printed `database_id`. It is not a secret and is committed.

   The D1 database is already created. Its database_id is 3046d967-a07d-4bc9-9cf1-eb745c775bc5

2. **Add the binding and vars** to `wrangler.jsonc` at the top level, next to `ratelimits`. Cursor can make this edit once Fred provides the id.

   ```jsonc
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "fsn-accounts",
       "database_id": "<database_id>",
       "migrations_dir": "worker/db/migrations"
     }
   ],
   ```

   In `"vars"`, add:

   ```jsonc
   "ENVIRONMENT": "production",
   "AUTH_EMAIL_FROM": "Fantasy Stat Nerds <signin@fantasystatnerds.com>"
   ```

   Then regenerate types and commit the updated `worker-configuration.d.ts`:

   ```sh
   npm run cf-typegen
   ```

3. **Local secrets** in `.dev.vars` (git-ignored; copy from `.dev.vars.example`, which Phase B updates to list these names):

   ```sh
   ENVIRONMENT=development
   # Optional locally; dev prints the link to the console instead of emailing.
   # RESEND_API_KEY=
   ```

4. **Create and apply migrations locally.** Cursor writes the SQL file.

   ```sh
   npx wrangler d1 migrations create fsn-accounts init_auth   # creates worker/db/migrations/0001_init_auth.sql
   npx wrangler d1 migrations apply fsn-accounts --local
   npx wrangler d1 migrations list fsn-accounts --local
   npx wrangler d1 execute fsn-accounts --local --command "SELECT name FROM sqlite_master WHERE type='table'"
   ```

   `npm run dev` (Vite + Cloudflare plugin) uses the same local state under `.wrangler/state`.

5. **Remote (production) D1.** **Do not apply during Phase B.** Apply it only as part of the final release, after the staging pass:

   ```sh
   npx wrangler d1 migrations apply fsn-accounts --remote
   ```

6. **Staging Worker + its own D1.** This is the target before the final merge. Set it up at the end of B or early in F.

   ```sh
   npx wrangler d1 create fsn-accounts-staging
   ```

   Add an `env.staging` block to `wrangler.jsonc`. Bindings and vars are **not** inherited by environments, so repeat them:
   - `name: "fantasy-stat-nerds-staging"`.
   - No custom-domain route; use workers.dev.
   - `vars`: `APP_NAME`, `ENVIRONMENT: "staging"`, `AUTH_EMAIL_FROM`.
   - The same `ratelimits` entries.
   - `d1_databases` with `binding: "DB"`, `database_name: "fsn-accounts-staging"`, its own `database_id`, and the same `migrations_dir`.

   Then:

   ```sh
   npx wrangler d1 migrations apply fsn-accounts-staging --remote --env staging
   npx wrangler secret put RESEND_API_KEY --env staging
   CLOUDFLARE_ENV=staging npm run build && npx wrangler deploy
   ```

   With `@cloudflare/vite-plugin`, the environment is chosen at build time via `CLOUDFLARE_ENV`. Confirm this against the current Cloudflare docs when doing it.

7. **Production email secret** (pre-launch, Phase F):

   ```sh
   npx wrangler secret put RESEND_API_KEY
   ```

   Before the domain is verified, Resend only sends from `onboarding@resend.dev` to the Resend account owner's address. That is enough for a staging smoke test to Fred's own inbox. Verify the `fantasystatnerds.com` sending domain in Resend before launch.

Never put `RESEND_API_KEY` in `wrangler.jsonc`, code, `.dev.vars.example`, or CI logs.

---

## 11. Tests

### Test infrastructure
- Worker auth tests run in the Node environment (`// @vitest-environment node` at the top of each file) so `crypto.subtle` and Workers-style `Request`/`Response` behave. The default jsdom environment stays for UI tests.
- **D1 in unit tests:** prefer `getPlatformProxy` from the existing `wrangler` devDependency, with `persist: false`, so no new package is needed.
  - Add a harness at `worker/testing/d1Harness.ts` that creates the proxy, applies every file in `worker/db/migrations/` in order with `DB.exec`, and returns `{ env, dispose }`.
  - Add `worker/testing` to `tsconfig.worker.json`'s `exclude`.
  - Fallback: if that proves slow or flaky in CI, switch to `@cloudflare/vitest-pool-workers` in a separate `vitest.worker.config.ts`. Record the reason in the commit message.
- Time is passed in as a `now` argument (ms) to token, session, and rate-limit functions, so expiry tests need no fake timers.
- Email delivery is behind one function, so tests stub `fetch` for Resend and spy on `console.log`. No test ever sends real email.

### Security tests (one or more per rule; worker test files next to their modules)

| Rule | Test |
|---|---|
| Token hash only | After send-link, the `magic_link_tokens` row's `token_hash` ≠ the raw token and equals `hashToken(raw)`, and no column contains the raw token. After verify, the `sessions.id_hash` ≠ the cookie value. |
| Single use | Verify the same token twice: first 200, second 410 `link_invalid`. Two concurrent verifies (`Promise.all`): exactly one 200. Sending a new link makes the previous token return 410. |
| Expiry | Token verified at `created + 15min - 1ms` → 200. At `created + 15min` → 410. Session past `expires_at` → `/api/me` 401 with a clearing cookie, and the row is deleted. Activity after 24h+ extends `expires_at` to now+30d and re-sets the cookie; activity within 24h does not write. |
| Cookie flags | The `Set-Cookie` from verify contains `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age=2592000`, and no `Domain`. Logout clears with `Max-Age=0` and deletes the row. |
| Rate limit | Requests 1–5 for one email → 202, the 6th → 429 with a `Retry-After` > 0. Twenty different emails from one IP → 202, the 21st → 429. The window resets after 1h (via `now`). Denied attempts still count. |
| Enumeration safe | Create a user for `a@x.com`. Send-link for `a@x.com` and `b@x.com` → same status, identical body bytes, same headers (ignoring `Date`), and the same email subject/body apart from the link. At the limit, both give identical 429 bodies. Verify failures for unknown, expired, and used tokens give identical 410 bodies. |
| Dev-only console link | `ENVIRONMENT=production`: `console.log` never receives the link, the body has no `devLink`, and Resend `fetch` is called with the bearer key. `ENVIRONMENT` unset → same as production. `ENVIRONMENT=staging` → same as production. `ENVIRONMENT=development`: the link is logged, `devLink` is present, and Resend is not called. |
| Secrets | Production without `RESEND_API_KEY` → 503 `email_unavailable` (same for any email). A grep-style test asserts `wrangler.jsonc` has no `RESEND_API_KEY` key. |
| CSRF / origin | POST/PUT with a missing or foreign `Origin` → 403 on magic-link, verify, logout, and sleeper-link. GET `/api/me` is unaffected. |
| Validation | Bad email → 400 (and no rate-limit row written for an invalid email). Bad username → 400. Body over 4 KB → 400. |
| Sleeper link | Unknown username (stubbed client `not_found`) → 404 and no row. Valid → the row stores the canonical id and username. A second PUT replaces it (one row per user). `/api/me/leagues` without a link → 403 `sleeper_link_required`; without a session → 401. |

Also unit test `shared/validation/email.ts`, `tokens.ts`, `cookies.ts`, and `myLeaguesNavItems.ts` (≤3 rows, the current-league swap, the `moreCount` math).

### UI tests (Testing Library, `fetch` mocked like `src/pages/discovery.flow.test.tsx`)
- `SignInPage`:
  - Invalid email shows an error and sends no request.
  - Valid email → navigates to check-email with the email.
  - 429 shows the exact notice, disables the CTA, and re-enables it after `Retry-After`.
  - The copy is the same for any response body (no branching on server fields).
- `CheckEmailPage`: shows the email and "15 minutes". Resend success shows a live message; Resend 429 shows the notice. "Use a different email" clears the field. A direct visit redirects to `/sign-in`.
- `VerifySignInPage`:
  - Posts exactly once under `<StrictMode>`.
  - Strips the hash.
  - 200 navigates to `next`.
  - 410 navigates to `/sign-in/expired`.
- `LinkExpiredPage`: prefills from sessionStorage; CTA label "Email me a new link".
- `LinkSleeperPage` / `SleeperUsernameForm`:
  - "Step 2 of 2" shows only when unlinked.
  - The match card shows the avatar, username, and "{n} leagues found".
  - "Not you?" resets. Not found shows the field error.
  - Save navigates by mode.
- `MyLeaguesPage`: unlinked prompt copy; linked renders `LeaguesPanel` rows; error with retry.
- `SidebarNav`:
  - Signed out: the Phase A card, no My leagues item.
  - Signed in unlinked: My leagues without a list.
  - Signed in linked with 7 leagues: 3 rows + "+4 more".
  - The current league is highlighted, with `aria-current`.
  - No league section links present (assert no "Leaguemates"/"H2H" links in the sidebar).
  - The account card shows the name + FREE and links to `/account`.
- `AccountPage`: identity, badge, "7 leagues linked", Change → `/link-sleeper`, the "Stays signed in for 30 days" text, and Sign out calls logout and navigates home.
- `shellPageTitle.test.ts`: new titles.
- `RequireSignedIn`: redirects when signed out.

### E2E (Playwright)
New file `e2e/auth.spec.ts`. It hits the real local Worker + local D1; only Sleeper is mocked where noted.
- `test.use({ viewport: { width: 375, height: 812 } })` for the whole file.
- A Playwright `globalSetup` (or a `beforeAll`) runs `npx wrangler d1 execute fsn-accounts --local --command "DELETE FROM auth_rate_limits"` so repeated local runs do not trip the per-IP limit.
- Each test uses a unique email (`e2e+<timestamp>@example.test`).

Tests:
1. **Sign-in flow at 375px.**
   1. Open `/sign-in` and check the "Step 1 of 2" text.
   2. Fill the email and click "Email me a link".
   3. Capture the `POST /api/auth/magic-link` response with `page.waitForResponse` and read `devLink`.
   4. Assert the check-email copy includes the email and "15 minutes".
   5. `page.goto(devLink)` → lands on `/link-sleeper` with "Step 2 of 2".
   6. Reload: still signed in (Menu → the drawer shows the account card).
   7. Open the drawer and check there is no horizontal overflow (`document.documentElement.scrollWidth <= 375`).
   8. Go to `/account`, click Sign out → lands on `/`, and the drawer shows "Not signed in".
2. **Used link.** Visit the same `devLink` a second time → "This link no longer works" with the email prefilled.
3. **Link Sleeper UI** (Sleeper stubbed):
   - Stub `/api/discovery/by-username/*`, `/api/me/sleeper-link`, and `/api/me/leagues` with `page.route` fixtures, since the Worker's Sleeper call cannot be intercepted from the browser.
   - Check the match card, "That's me, link it", and `/my-leagues` listing leagues.
   - At 375px the drawer shows 3 leagues + "+N more".
4. **Too many** (optional if it is slow): 6 sends for one email → the notice shows and the CTA is disabled.

Never use a real inbox or Resend in e2e. `devLink` exists only because `.dev.vars` sets `ENVIRONMENT=development`.

### CI changes (`.github/workflows/ci.yml`)
Add after `build`:
1. `cp .dev.vars.example .dev.vars`. The example must contain `ENVIRONMENT=development` and nothing secret.
2. `npx wrangler d1 migrations apply fsn-accounts --local`.
3. `npx playwright install --with-deps chromium`.
4. `npm run test:e2e`.

Keep the existing steps and their order. CI stays green at every commit that touches CI.

---

## 12. Suggested commit sequence (small, single-purpose; all on `accounts-pro`)

Each commit passes lint, format:check, typecheck, test:unit, and build on its own.

1. `docs(adr): ADR-011 accounts in D1 with magic-link sessions`. Narrows ADR-004 (no auth) and ADR-007 (no DB) to "D1 for accounts only". Links this plan.
2. `chore(wrangler): add D1 binding, ENVIRONMENT and AUTH_EMAIL_FROM vars` + `.dev.vars.example` names + `npm run cf-typegen` output. Needs Fred's `database_id`.
3. `feat(db): 0001_init_auth migration`.
4. `test(worker): D1 test harness via getPlatformProxy`.
5. `feat(auth): token create/hash helpers` + tests.
6. `feat(auth): session cookie builder` + tests.
7. `feat(auth): session create/resolve/renew/delete` + tests.
8. `feat(auth): send-link rate limit in D1` + tests.
9. `feat(auth): link email composer and sender (dev console / Resend)` + `readAuthEnv` + tests.
10. `feat(http): same-origin guard; generalize method guard` + tests.
11. `feat(shared): email validation and account API contracts` + tests.
12. `feat(api): POST /api/auth/magic-link` + `accountRouter` wiring + tests (enumeration, rate limit, dev link).
13. `feat(api): POST /api/auth/verify` + tests (single use, expiry, cookie).
14. `feat(api): POST /api/auth/logout and GET /api/me` + tests.
15. `feat(api): PUT /api/me/sleeper-link and GET /api/me/leagues` + tests.
16. `refactor(client): extract parseApiJson from discovery client`.
17. `feat(client): account API client, AuthProvider, MyLeaguesProvider`.
18. `feat(ui): IconWell lg size, AuthScreen, EmailLinkForm, RateLimitNotice`.
19. `feat(ui): sign-in, check-email, verify, expired pages; remove SignInPlaceholderPage` + tests.
20. `feat(ui): SleeperUsernameForm and Link Sleeper page` + tests.
21. `feat(ui): My leagues page` + tests.
22. `feat(shell): signed-in sidebar (My leagues list, account card), page titles` + tests.
23. `feat(ui): hide Tools sign-in button when signed in`.
24. `feat(ui): Account page` + tests. Kept separate because it is pending Fred's OK.
25. `test(e2e): 375px sign-in flow; run e2e in CI`.
26. `docs: env vars, runbook D1/secret steps, CURRENT_STATUS` (`docs/deployment/ENVIRONMENT_VARIABLES.md`, `docs/OPERATIONS_RUNBOOK.md`, `docs/CURRENT_STATUS.md`).

---

## 13. Team rules (apply to every commit)
- Small single-purpose files. Split before ~400 lines. Worker route files hold handlers only; D1 access lives in `worker/auth/*` modules.
- No dead code, no unused exports, no commented-out code, no restating comments, no no-op wrappers. Comments explain *why* only.
- No duplication:
  - Reuse `json`, `invalidInput`, `sleeperErrorResponse`, `uncachedSleeperJson`, `clientIp`, `validateSleeperUsername`, `sleeperAvatarUrl`, `discoverByUserId`, `fetchDiscoveryByUsername`, `LeaguesPanel`, `TextInput`, `Button`, `Badge`, `IconWell`, `leagueInitials`, `countLabel`.
  - TTL constants are defined once and imported by the Worker, SPA copy, and tests.
- Tokens only; no raw hex colors in components. Mock-only colors are mapped as listed in section 8.
- Accessibility:
  - Labels on inputs; `role="alert"` for field errors and `role="status"` for the notice.
  - 44px targets; visible focus.
  - The drawer focus trap keeps working with the new items.
- CI green: lint, format:check, typecheck, test:unit, build, e2e. knip is not installed; do not add it in B.

---

## 14. Verification and acceptance checklist

**Setup**
- [ ] `fsn-accounts` created; `DB` binding + `migrations_dir` in `wrangler.jsonc`; `worker-configuration.d.ts` regenerated.
- [ ] `npx wrangler d1 migrations apply fsn-accounts --local` applies `0001` cleanly on a fresh state.
- [ ] `.dev.vars.example` lists `ENVIRONMENT` (and a commented `RESEND_API_KEY`), with no real values.

**Auth**
- [ ] Locally: enter an email → the link is printed in the Worker console → opening it signs in and lands on Step 2.
- [ ] Links expire at exactly 15 minutes and work once. A second use shows "This link no longer works".
- [ ] The session survives a refresh and a browser restart. The cookie shows `HttpOnly`, `Secure`, `SameSite=Lax` in DevTools. `/api/me` renews after 24h of inactivity (unit-tested).
- [ ] Sign out deletes the D1 row (check with `wrangler d1 execute ... --local`) and returns to signed-out UI.
- [ ] 6th send for one email in an hour → amber notice, disabled CTA. 21st from one IP → same.
- [ ] Check-email, expired, and too-many screens read identically for a new and an existing email.
- [ ] With `ENVIRONMENT` unset or `production`, no link is logged and no `devLink` is returned.

**Sleeper**
- [ ] A real Sleeper username links; an unknown one shows the field error and saves nothing.
- [ ] Change from Account replaces the link (one row per user).
- [ ] `/my-leagues` lists leagues when linked and shows the link prompt when not.

**Shell**
- [ ] Signed-in drawer (375px) and desktop sidebar show Home, My leagues (≤3 + "+N more"), Tools (Lineup PRO + Soon), and the account card with FREE.
- [ ] The current league is highlighted when it is in the user's list.
- [ ] No league section links in the sidebar. League sections are still only in `LeagueSectionTabs`.
- [ ] Signed-out shell is unchanged from Phase A.

**Regression and scope**
- [ ] Public Home search, league pages, and all history pages work signed out and signed in, with no gates added.
- [ ] No Stripe, paywall, or Lineup code.
- [ ] CI green, including the new e2e step.

---

## 15. Handoff to Phase C

Phase C gets:
- **`getSessionUser`**, exported from `worker/auth/sessions.ts` and wrapping `resolveSession`. It returns `{ user, sleeperLink | null, setCookie | null }` or `null`. C's `worker/auth/entitlements.ts` should build `requireSession` / `requireLinkedSleeper` on top of it rather than re-reading cookies.
- **Error codes** `auth_required` (401) and `sleeper_link_required` (403), in `shared/api/account.ts`. The Phase C doc writes these in uppercase; C should use the existing lowercase codes.
- **`/api/me`** shape and `useAuth()` / `useMyLeagues()` hooks, for UI gates and "Sign in to see H2H" prompts.
- **`RequireSignedIn`**: a pattern C can extend with `returnTo`. B deliberately has no `returnTo`.
- **Sidebar model:** there are no league items in the sidebar to lock. C's gates live on league pages/tabs and their APIs. The Phase C doc's "sidebar gated items lock" line is obsolete and should be updated.
- **Onboarding order** is enforced only at verify (→ `/link-sleeper`) and on My leagues. C decides what an unlinked signed-in user sees on gated pages.
- **`users.plan`** defaults to `'free'`. Phase D owns Stripe storage and flipping it to `'pro'`.
