# Fantasy Stat Nerds — Master plan (accounts + Pro)

10/3 decision: tools launch free behind sign-in; Pro is built but behind `PRO_BILLING_ENABLED` until Sleeper approves commercial use. See phases/PHASE_F_FREE_LAUNCH_DEPLOY.md.

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Audience:** Cursor (and Fred as middleman)  
**Status:** Draft for implementation sequencing

---

## End goal (read this first)

Ship **fantasystatnerds.com** as a three-tier product on the existing React + Vite + Cloudflare Workers stack:

1. **Public (no account)** — Most of today's Sleeper history remains usable via username search.
2. **Free account** — Email magic-link + linked Sleeper unlocks deeper history features and a "my leagues" home hub.
3. **Pro (paid)** — Subscription unlocks **Tools** (Lineup first; Injuries / Scores / Gameday / Waivers later).

**Not the goal of this program:** rebuild league analytics from scratch, add a Sleeper history warehouse, multi-platform (ESPN/Yahoo), or ship every tool on day one.

---

## Locked product access matrix

| Tier | Requirements | Features |
|------|----------------|----------|
| **Public** | None (username search) | Home search, leagues list, **Overview**, **Leaguemates**, **Seasons**, **Portfolio** |
| **Free account** | Magic-link session **and** linked Sleeper `user_id` | **H2H / rivalries**, **Playoffs**, **Drafts**, **manager / individual user pages**; **My leagues** hub from linked account; can still search other usernames |
| **Pro** | Free account + active Stripe subscription | **Tools** (Lineup V1; others SOON), future paid features |

**Design shell (locked):** sidebar navigation — see wireframes under `/workspace/fsn-audit/active/shell/` and handoffs under `active/pro/`. Signed-out: Home + Tools + Sign in footer; dashed My leagues placeholder. Signed-in: Home + My leagues + Tools + league or tools context + PRO badge / Account.

**Unlock path for Pro (Design):** email → magic link → link Sleeper → Stripe pay → Open Lineup. Incomplete flows resume at first missing step.

---

## Architecture (target)

```
Browser SPA (React + Vite + Tailwind + React Router)
        │
        ▼
Cloudflare Worker `/api/*`
        ├── Public history routes (existing Sleeper assemble + cache) — stay public where matrix says public
        ├── Account session + entitlement middleware
        ├── Account routes (link Sleeper, me, my leagues)
        ├── Stripe webhook + checkout session
        └── Pro tool routes `/api/tools/*` (Lineup later)
        │
        ├── Cloudflare D1  → users, sessions, sleeper_link, entitlements, stripe ids
        ├── Sleeper public API → league history + tool inputs (source of truth for sports data)
        ├── Cloudflare Email Sending → magic links
        └── Stripe → Checkout + Customer Portal + webhooks
```

### Decisions that supersede older ADRs

| Old ADR | New direction |
|---------|----------------|
| ADR-004 No user authentication | **Superseded for accounts** — magic-link auth added. Public history remains usable without login. |
| ADR-007 No database | **Narrowed** — still **no** Sleeper history DB. **D1 allowed** for accounts, sessions, entitlements, Stripe ids only. |

League history remains: fetch → validate → normalize → calculate in memory → short-lived cache. Never treat D1 as a second Sleeper warehouse.

### Security baseline (every phase that touches auth/billing)

- Session cookie: HttpOnly, Secure, SameSite=Lax (or Strict if compatible), signed/random token, server-side session row in D1, expiry + logout.
- No Sleeper passwords. No password auth for FSN.
- Secrets only via Wrangler secrets / `.dev.vars` (never `VITE_` for private keys).
- Parameterized SQL only.
- Rate-limit magic-link send and login endpoints.
- Stripe webhooks: verify signature before mutating entitlements.
- Pro/tool APIs: require session + `pro_active` (or equivalent).
- Account-gated history APIs: require session + linked Sleeper.

---

## Phase map (implement in order)

| Phase | Name | Outcome |
|-------|------|---------|
| **A** | Sidebar shell (UI) | Design sidebar live; public history still works; gates can be visual only |
| **B** | Auth + D1 + Sleeper link | Magic link, sessions, account row, link Sleeper, My leagues data |
| **C** | Free-account feature gates | H2H / Playoffs / Drafts / manager pages enforce account+link |
| **D** | Stripe Pro | Checkout, webhook, Tools paywall, entitlement |
| **E** | Lineup tool | Port CLI checker → Worker + Pro UI |
| **F** | Polish + production | Onboard resume, Account/billing UX, secrets checklist, deploy verify |

Detailed plan for the remaining work: `phases/PHASE_F_FREE_LAUNCH_DEPLOY.md`. Phases A–E are built.

**Cursor rule:** Implement **one phase per PR/session** unless Fred explicitly combines. Always read this master plan + the phase file + `docs/PROJECT_CONTEXT.md` + `docs/CURRENT_STATUS.md` before coding. Do not jump ahead (e.g. no Stripe in Phase A).

---

## Shared references

- Design mocks/handoffs: `/workspace/fsn-audit/active/shell/`, `/workspace/fsn-audit/active/pro/`
- CLI tool source: `/workspace/fsn-audit/premium-scripts/`

---

## Success for the whole program

- Public users can still explore free history without an account.
- Signed-up + linked users get gated history + My leagues hub.
- Paying Pro users open Lineup successfully after webhook entitlement.
- No Sleeper history persisted as source of truth in D1.
- Lint / typecheck / unit tests pass on each phase merge.
