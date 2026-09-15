# Phase B — Auth + D1 + Sleeper link

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Phase A shell merged  
**Related design:** `/workspace/fsn-audit/active/pro/PREMIUM_ACCOUNT_HANDOFF.md`, onboard mocks in `active/pro/`

---

## End goal reminder

Free account = magic-link session **plus** linked Sleeper identity. That unlocks gated history in Phase C and is required before Pro in Phase D/E. Public history remains available without an account.

---

## Phase goal

1. Add **Cloudflare D1** for accounts/sessions/links only.  
2. Implement **email magic-link** auth + **HttpOnly session cookie**.  
3. Implement **link Sleeper username** → store `user_id` + username on the account.  
4. Populate **My leagues** from the linked Sleeper user.  
5. Wire shell **Sign in** / Account footer to real auth state (still signed-out vs signed-in UI).

---

## Prerequisites

- Phase A on main
- Cloudflare account can create D1 binding in `wrangler.jsonc`
- Choose email provider: **Resend** unless Fred specifies otherwise
- Local `.dev.vars` for secrets (document names in README / OPERATIONS notes)

---

## Data model (D1) — minimum tables

Document final SQL in `docs/` or `worker/db/migrations/` (keep migrations small and numbered).

**users**  
- `id` (text PK / uuid)  
- `email` (unique, normalized lowercase)  
- `created_at`, `updated_at`

**sessions**  
- `id` / token hash (PK)  
- `user_id` FK  
- `expires_at`  
- `created_at`

**magic_link_tokens**  
- `token_hash`, `user_id` or email, `expires_at`, `consumed_at`

**sleeper_links**  
- `user_id` FK unique  
- `sleeper_user_id`  
- `sleeper_username`  
- `linked_at`

**entitlements** (can stub now for Phase D)  
- `user_id` FK  
- `plan` (`free` | `pro`)  
- `stripe_customer_id` nullable  
- `stripe_subscription_id` nullable  
- `pro_active_until` / `status`  
- Leave Pro inactive by default

**Do not** store league matchup history in D1.

---

## API surface (add)

All JSON, Zod-validated bodies where applicable.

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/magic-link` | Body `{ email }` → send link (always generic success message) |
| GET | `/api/auth/callback` | Consume token → set session cookie → redirect to app |
| POST | `/api/auth/logout` | Clear session |
| GET | `/api/me` | Current user + link + entitlement summary (401 if anon) |
| POST | `/api/me/sleeper-link` | `{ username }` → resolve via existing Sleeper client → save |
| DELETE | `/api/me/sleeper-link` | Optional unlink |
| GET | `/api/me/leagues` | Linked user's leagues via Sleeper (401/403 if no link) |

### Session cookie

- Name e.g. `fsn_session`
- HttpOnly, Secure (prod), SameSite=Lax
- Store only session id; server looks up row
- Expiry: suggest 30 days sliding or 14 days fixed — document choice in PR

### Magic link

- Token high-entropy; store **hash** only
- Short TTL (e.g. 15–30 minutes), single use
- Rate-limit by IP + email
- Email copy: simple "Sign in to Fantasy Stat Nerds" + button/link
- Dev: allow logging link to server console if email not configured, behind explicit env flag

### Sleeper link

- Reuse existing Sleeper user lookup (same as public search)
- On failure: 404-style JSON, do not create fake ids
- Linking required before My leagues list

---

## Frontend

- Sign in entry from sidebar footer → email form → "check your email" state (use onboard mocks as guidance)
- Callback route handled by API redirect into SPA signed-in home / My leagues
- Sidebar footer signed-in: username/email + plan badge `Free` (Pro comes in D)
- My leagues: real list when linked; CTA to link Sleeper if not linked
- Keep public Home search working when signed out **and** signed in

---

## Out of scope

- Stripe / Checkout / webhooks (Phase D)
- Enforcing gates on H2H/Playoffs/Drafts/manager (Phase C) — can leave pages open still, but `/api/me/*` must be solid
- Lineup tool
- Changing public assemble/cache behavior
- OAuth / passwords / Sleeper OAuth

---

## Security checklist

- [ ] No secrets in client bundle  
- [ ] Parameterized D1 queries  
- [ ] Token hashing  
- [ ] Rate limits on magic-link  
- [ ] Generic responses (don't reveal if email exists)  
- [ ] CSRF strategy documented (SameSite cookie + same-origin; add CSRF token if needed for cookie mutating POSTs)

---

## Acceptance criteria

- [ ] D1 bound in wrangler; migrations apply cleanly locally + documented for prod  
- [ ] User can request magic link and complete sign-in locally  
- [ ] Session persists across refresh; logout clears it  
- [ ] User can link a real Sleeper username; `/api/me/leagues` returns leagues  
- [ ] Sidebar reflects signed-in vs signed-out  
- [ ] Public anonymous search still works  
- [ ] lint / typecheck / unit tests pass (add tests for token consume, link validation)

---

## Handoff to Phase C

Auth + link work. Phase C flips **feature gates** so H2H/Playoffs/Drafts/manager require session+link on both UI and API.
