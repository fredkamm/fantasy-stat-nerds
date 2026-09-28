# Phase C: Sign-in gate (H2H first)

**Repo:** `fredkamm/fantasy-stat-nerds`
**Branch:** `accounts-pro` only (never `main`). Small commits.
**Prepared by:** FSN Head Dev
**Date:** 2026-09-28 (replaces the 2026-09-24 version in `superseded/`)
**Scope (Fred, 2026-09-28):** gate **H2H / Rivalries only** to start, and it needs only a **signed-in account** (no Sleeper link check). Playoffs, Drafts and manager pages stay public for now; Fred decides other gated pages in a later pass.
**Depends on:** Phase A + Phase B on `accounts-pro`, head `8c04631` (Phase B audit passed, no fixes pending)
**Specs:** `PHASE_B_AUTH_D1_SLEEPER_LINK.md` (section 15 is the handoff to this phase), `../CURSOR_MASTER_ACCOUNTS_PRO.md`
**Design:** Designer's locked H2H page draft (`active/pro/PHASE_C_GATE_HANDOFF.md`) is awaiting Fred's approval. C2 uses placeholder copy until then.

---

## 1. End goal

Phase C puts the first page behind sign-in:

- **Public, no account:** username search, leagues, Overview, Leaguemates, Seasons, Playoffs, Drafts, manager pages, Portfolio.
- **Signed in:** H2H / Rivalries. My leagues also needs a linked Sleeper account, as Phase B built it. More pages move behind sign-in later, one at a time, when Fred decides.
- **Pro:** Tools, starting with Lineup (Phase D/E). Not built here.

H2H checks only for a session, not for a `sleeper_links` row. Sign-up still sends new users through Link Sleeper (Phase B `handleVerify`), so most signed-in users will be linked anyway.

When Phase C is done:

1. The Worker returns 401 JSON for the H2H APIs when the caller is not signed in. Hiding things in the UI is not the gate.
2. The H2H tab stays visible. Opening it signed out shows a faded, non-interactive sample preview of the H2H view with a short "Sign in to view more" prompt (header and tabs stay).
3. After signing in from that prompt (and linking Sleeper, if Phase B's sign-up flow asks), the user lands back on H2H.
4. Public pages behave exactly as they do now, signed out and signed in.

---

## 2. What exists at `8c04631` (read before coding)

### Worker
- `worker/index.ts`: `handleRequest` runs `enforceApiRateLimits`, then `routeAccountApi`, then one `url.pathname.match(...)` per history route, each guarded by `methodNotAllowed(request, "GET")`.
- `worker/auth/sessions.ts`:
  - `resolveSession(db, request, now)`: reads the `fsn_session` cookie, joins `users` + `sleeper_links`, deletes expired rows, slides expiry after 24h and returns `setCookie`.
  - `getSessionUser(db, request, now = Date.now())`: wraps `resolveSession`, returns `{ user: { id, email, plan }, sleeperLink | null, setCookie | null }` or `null`. Its comment says "Phase C handoff. History routes must not call this yet." Only a test calls it today.
  - `clearingCookieIfPresent(request)`: clearing cookie when a stale cookie was sent.
- `worker/routes/accountMe.ts`:
  - local `authRequired(request)`: 401 `{ error: "auth_required", message: "Sign in to continue." }` plus `clearingCookieIfPresent`.
  - `handleMyLeagues`: inline 403 `{ error: "sleeper_link_required", message: "Link a Sleeper account to see your leagues." }` with the renewed cookie. This is already a free-account gate, written inline.
- `worker/routes/jsonResponse.ts`: `json(data, status, cacheable)`, `invalidInput`, `sleeperErrorResponse`, `methodNotAllowed`, `withSetCookie(response, cookie)`.
- `worker/routes/leagueHandler.ts`: `cachedSleeperJson(request, load, onError)` goes through `withJsonCache` (`worker/http/cachedJson.ts`), which stores successful GETs in `caches.default` keyed by URL and sets `Cache-Control: public, max-age=90, s-maxage=90` on the response.
- `worker/db/migrations/0001_init_auth.sql`: `users.plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro'))`, `sessions`, `magic_link_tokens`, `sleeper_links` (PK `user_id`), `auth_rate_limits`. **No entitlements table.** Phase C adds no migration.
- `shared/api/account.ts`: `MeResponse { user { id, email, plan }, sleeper | null, session }`, TTL constants. The error codes are not in this file (Phase B section 15 says they are; they are inline strings in `accountMe.ts`).

### History API routes and who calls them

| API | Handler | SPA caller | Phase C |
|---|---|---|---|
| `GET /api/discovery/by-username/:u`, `/by-user-id/:id` | `routes/discovery.ts` | Home, `/users/:userId`, Link Sleeper preview | public |
| `GET /api/users/:id/portfolio` | `handleUserPortfolio` | `UserProfilePage` (Portfolio tab) | public |
| `GET /api/leagues/:id` | `handleLeagueSummary` | `LeagueShell` | public |
| `GET /api/leagues/:id/overview` | `handleLeagueOverview` | `LeagueOverviewProvider` (Overview, Leaguemates, Seasons list, manager cards used by other tabs) | public |
| `GET /api/leagues/:id/seasons/:season` | `handleSeasonDetail` | `SeasonPage` | public |
| `GET /api/leagues/:id/seasons/:season/playoff-implications` | `handlePlayoffImplications` | `SeasonPage` (playoff race on the current season) | public (part of Seasons) |
| `GET /api/leagues/:id/h2h/board` | `handleH2hBoard` | `H2hBoardPanel` | **gated** |
| `GET /api/leagues/:id/h2h` | `handleH2hSeries` | `H2hSeriesPanel` | **gated** |
| `GET /api/leagues/:id/seasons` | `handleSeasonsHub` | `PlayoffsPage` only (playoff leaderboard) | public (for now) |
| `GET /api/leagues/:id/drafts` | `handleDraftsHub` | `DraftPage` | public (for now) |
| `GET /api/leagues/:id/managers/:managerId` | `handleManagerProfile` | `ManagerProfilePage` | public (for now) |

Note: the Seasons tab (`LeagueSeasonsPage`) reads `overview.seasonTimeline`, not `/seasons`. The `/seasons` hub is the Playoffs tab's data, despite its name. Do not rename it in Phase C.

### SPA
- `src/app/router.tsx`: `AppShell` layout. Account pages sit under the `RequireSignedIn` layout route. `leagues/:leagueId` renders `LeagueShell` with children: index (Overview), `members`, `managers/:managerId`, `h2h`, `playoffs`, `seasons`, `seasons/:season`, `players`, `players/:playerId`, `draft`.
- `src/components/layout/LeagueShell.tsx`: renders `LeagueSectionTabs` above `<Outlet />`, so anything a child route renders appears under the league header and tabs.
- `src/components/layout/LeagueSectionTabs.tsx` + `leagueNavLinks.ts`: underline scroll tabs Overview, Leaguemates, H2H / Rivalries, Playoffs, Drafts, Seasons. No auth awareness. Phase C does not change them.
- `src/components/account/RequireSignedIn.tsx`: `useAuth()`; `LoadingState` while loading, `<Navigate to="/sign-in" replace />` when signed out, else `<Outlet />`. Phase C copies this pattern.
- `src/lib/auth/`: `AuthProvider.tsx`, `authContextObject.ts` (`status: "loading" | "signedOut" | "signedIn"`, `me`, `refresh`, `signOut`, `clearLocal`), `useAuth.ts` (throws outside the provider), `useMyLeagues.ts`, `signInEmail.ts` (storage helper pattern with try/catch).
- `src/pages/account/VerifySignInPage.tsx`: after `verifyMagicLink`, `refresh()` then `navigate(body.next)`. `body.next` is `/link-sleeper` or `/my-leagues` (`worker/routes/accountAuth.ts` `handleVerify`).
- `src/components/account/SleeperUsernameForm.tsx`: after save, `afterSave: "my-leagues" | "account" | "stay"` decides where to go. `LinkSleeperPage` passes `"my-leagues"` on first link.
- Shell: `AppShell.tsx`, `shell/SidebarNav.tsx`, `shell/MyLeaguesNav.tsx`. The sidebar/drawer is app-level only (Home, My leagues, Tools, account card). There are no league items in it to lock. Phase C does not change the shell.
- My leagues as the home hub is already done in Phase B: `/my-leagues` is under `RequireSignedIn`, `GET /api/me/leagues` returns 401/403 without a free account, verify and signed-in `/sign-in` land there, and the sidebar lists the leagues. No Phase C work.

### Tests that must keep passing
- Page tests (`src/pages/league/h2h.page.test.tsx`, `draft.hub.test.tsx`, `playoffs.hub.test.tsx`, `manager.profile.test.tsx`) render the page components directly without `AuthProvider`. The UI gate goes on the route, not in the pages, so these stay untouched.
- `LeagueSectionTabs.test.tsx`, `e2e/smoke.spec.ts`, `e2e/league-tabs.spec.ts` only touch public tabs and tab labels. Phase C keeps the labels and tab code as they are.
- `worker/routes/account.sleeper-link.test.ts` and `account.session.test.ts` check `handleMyLeagues` / `handleMe` status codes and pass `now` explicitly. Keep the `now` parameter and the status codes.

---

## 3. Access matrix (source of truth for this phase)

| Surface | SPA route | API | Signed out | Signed in, no Sleeper link | Signed in, linked |
|---|---|---|---|---|---|
| Home search, leagues list | `/`, `/users/:userId` | discovery | ✅ | ✅ | ✅ |
| Portfolio | `/users/:userId?tab=portfolio` | `/api/users/:id/portfolio` | ✅ | ✅ | ✅ |
| Overview, Leaguemates | `/leagues/:id`, `/members` | `/overview`, `/api/leagues/:id` | ✅ | ✅ | ✅ |
| Seasons + season page | `/seasons`, `/seasons/:season` | `/seasons/:season`, `/playoff-implications` | ✅ | ✅ | ✅ |
| H2H / Rivalries | `/h2h` | `/h2h`, `/h2h/board` | prompt / 401 | ✅ | ✅ |
| Playoffs | `/playoffs` | `/seasons` | ✅ | ✅ | ✅ |
| Drafts | `/draft` | `/drafts` | ✅ | ✅ | ✅ |
| Manager page | `/managers/:managerId` | `/managers/:managerId` | ✅ | ✅ | ✅ |
| My leagues | `/my-leagues` | `/api/me/leagues` | Phase B (redirect / 401) | Phase B (link prompt / 403) | ✅ |
| Tools / Lineup | `/tools`, `/tools/lineup` | none yet | unchanged until Phase D | unchanged | unchanged |

The H2H APIs reuse the existing 401 body from `accountMe.ts`: `{ "error": "auth_required", "message": "Sign in to continue." }`, plus the clearing cookie when a stale cookie was sent. The My leagues 403 `sleeper_link_required` stays as it is.

No stack traces, no empty 200s.

---

## 4. Rules for every run
- Branch `accounts-pro`. Small single-purpose commits.
- Reuse what exists: `getSessionUser`, `clearingCookieIfPresent`, `json`, `withSetCookie`, `methodNotAllowed`, `RequireSignedIn`'s pattern, `EmptyState`, `LoadingState`, the `signInEmail.ts` storage pattern. Do not write parallel helpers.
- No dead code, no unused exports, no stubs for later phases, no restating comments.
- No new tests or fixtures. If a gate change breaks an existing test, update that test and nothing more.
- Verify at the end of every run: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

---

## 5. Runs

Hand these to Cursor one at a time, in order. C1 is the must-have (server enforcement). C2 makes the UI match. C3 is the return-to round trip.

### C1: Server gate on the H2H APIs

1. Create `worker/auth/access.ts`:
   - Move `authRequired(request)` here from `worker/routes/accountMe.ts` and export it.
   - Add `requireSession(request, env, now = Date.now())`, built on `getSessionUser(env.DB, request, now)`. It returns the session (`user`, `sleeperLink`, `setCookie`) or the `authRequired(request)` response when there is no session.
   - Shape it so Phase D can add a Pro check next to it using `user.plan`. Do not add that check or a `requirePro` stub now.
2. Update `worker/routes/accountMe.ts`: import `authRequired` from `access.ts`. Make `handleMyLeagues` use `requireSession` for its 401 and keep its existing 403 `sleeper_link_required` check. `handleMe` and `handleSleeperLink` keep `resolveSession` (they need `expiresAt` for `MeResponse`). Keep the `now` parameters.
3. In `access.ts`, add `withSession(request, env, handler)`: run `requireSession`; on failure return its response; on success call `handler()` and return its response with `Cache-Control: private, no-store` and the renewed cookie. Gated data must not leave with the `public` header that `withJsonCache` sets. Do the header change and cookie append in one header copy: extend `withSetCookie` in `worker/routes/jsonResponse.ts` to also take the Cache-Control value rather than writing a second copy helper.
4. In `worker/index.ts`, wrap these two dispatches with `withSession`, after `methodNotAllowed` and before the handler: `handleH2hBoard`, `handleH2hSeries`. The gate runs before `cachedSleeperJson`, so a `caches.default` hit can never skip it, and the cached copy never holds a `Set-Cookie`. Leave every other route public (table in section 2).
5. In `worker/auth/sessions.ts`, replace the `getSessionUser` comment ("History routes must not call this yet") with a one-line note that the access gate uses it.
6. Ride-along from the Phase B audit: drop the unneeded `export` on `SEND_LINK_LIMITS` in `worker/auth/rateLimit.ts`.
7. Verify (lint, typecheck, test, build). Commits: `feat(auth): requireSession gate, reuse in my-leagues`, `feat(api): require sign-in for the H2H APIs`, `chore(auth): unexport SEND_LINK_LIMITS`.

**Done when:** signed out, `curl` on `/h2h` and `/h2h/board` returns 401 `auth_required`; signed in (linked or not), 200 with `Cache-Control: private, no-store`. `/api/me/leagues` still returns 401 signed out and 403 when not linked. Overview, Leaguemates, season detail, playoff implications, the seasons hub, drafts, manager profile, discovery and portfolio still return 200 with no cookie.

### C2: H2H locked page (preview plus sign-in prompt)

Design direction (Fred, 2026-09-28): the top of the H2H view shows through as a faded, non-interactive preview, with one prompt about signing in. Final visuals and copy: `active/pro/PHASE_C_GATE_HANDOFF.md` and `active/pro/phase-c/h2h-locked.png`, pending Fred's approval. Until approved, use the copy below.

1. Create `src/components/account/SignInGate.tsx`, a layout route that follows `RequireSignedIn.tsx`:
   - `status === "loading"` then `LoadingState label="Loading your account"`.
   - `status === "signedIn"` then `<Outlet />` (no Sleeper link check).
   - Signed out: render the locked page in place (no redirect, so the URL stays on H2H).
2. The locked page prompt: heading "Sign in to view more" and a "Sign in" button to `/sign-in`. Nothing else. Build it from the existing `EmptyState` if it fits the handoff; otherwise a small component in the same folder, no new design tokens.
3. Preview behind the prompt: render the top of the H2H Matchup view from fixed sample data (a small constant next to the locked page, fake manager names shown blurred). It must make no API call and hold no real league data, since C1 blocks the H2H APIs for signed-out users. Reuse the existing H2H presentational components by passing them the sample data; do not copy their markup. Wrap the preview with `inert` and `aria-hidden="true"`, fade it to the page background, and keep it unselectable.
4. In `src/app/router.tsx`, inside the `leagues/:leagueId` route, wrap only `h2h` in `<Route element={<SignInGate />}>`. Leave `playoffs`, `draft` and `managers/:managerId` public. `LeagueShell` renders the header and `LeagueSectionTabs` above the outlet, so the tabs stay visible.
5. Leave `LeagueSectionTabs.tsx` and `leagueNavLinks.ts` unchanged. The H2H tab stays visible with its current label and no lock mark.
6. Verify (lint, typecheck, test, build). Commit: `feat(ui): locked H2H page with preview for signed-out users`.

**Done when:** signed out at 375px and desktop, H2H shows the faded sample preview and the Sign in prompt under the league tabs, nothing in the preview can be tapped or tabbed to, and the Network tab shows no request to the H2H APIs. Signed in (linked or not), H2H loads normally. Overview, Leaguemates, Playoffs, Drafts, Seasons, a season page and a manager page work signed out and signed in.

### C3: Return to H2H after sign-in

The magic link usually opens in a new tab, so tab-scoped `sessionStorage` would lose the target. Use `localStorage`.

1. Create `src/lib/auth/returnTo.ts` following `signInEmail.ts` (key `fsn.returnTo`, try/catch around storage):
   - `rememberReturnTo(path)`.
   - `takeReturnTo()`: reads and clears; returns the path only if it starts with a single `/` (not `//` or `/\`, and not a full URL), else `null`.
2. In the locked page from C2, the Sign in button calls `rememberReturnTo(pathname + search)` before navigating.
3. In `src/pages/account/VerifySignInPage.tsx`, when `body.next === "/my-leagues"`, navigate to `takeReturnTo() ?? body.next`. Leave `/link-sleeper` as is: a brand-new user still goes through Phase B's link step, and the stored path waits for it. This matches the locked verify screen note in `active/pro/PHASE_B_SCREENS_HANDOFF.md` (section 10: linked accounts go back to where they were).
4. In `src/components/account/SleeperUsernameForm.tsx`, for `afterSave === "my-leagues"` navigate to `takeReturnTo() ?? "/my-leagues"`. `"account"` and `"stay"` are unchanged.
5. Add one line to `docs/CURRENT_STATUS.md`: H2H / Rivalries (UI and API) now needs a signed-in account.
6. Verify (lint, typecheck, test, build). Commit: `feat(auth): return to the gated page after sign-in`.

**Done when:** a brand-new user signed out on `/leagues/:id/h2h?managerA=…&managerB=…` goes Sign in, opens the email link (new tab is fine), links Sleeper, and lands back on the same H2H URL. An existing linked user who signs in from the locked page lands straight back on it. A normal sign-in with no gate click still lands on `/link-sleeper` or `/my-leagues`.

---

## 6. Out of scope
- Stripe, `requirePro`, the `pro` plan check, Tools paywall (Phase D). Lineup (Phase E).
- Google sign-in (parked).
- Any D1 migration or entitlements table. `users.plan` stays as Phase B built it.
- Gating any page other than H2H (Fred decides those later).
- Sidebar, drawer, header, or tab changes. Lock marks on tabs.
- Renaming `handleSeasonsHub` / `/seasons`, changing public assemble or cache behavior.
- Handling a gated API 401 inside the pages beyond the existing error states (the route gate prevents those calls in normal use).
- New tests, fixtures, or e2e specs.

---

## 7. Handoff to Phase D
- `worker/auth/access.ts` holds the gate. Phase D adds the Pro check beside `requireSession` using `user.plan` from `getSessionUser`, and wraps `/api/tools/*` the same way `withSession` wraps the H2H routes. Gating another history page later is one more `withSession` wrap plus one more route inside `SignInGate`.
- `SignInGate` is the route-level pattern for a Pro route gate. `returnTo.ts` carries the user back after the pay step.
