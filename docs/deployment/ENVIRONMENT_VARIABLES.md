# Environment Variables

## Browser (`VITE_*`)

Copy `.env.example` → `.env` for local Vite. These values are public.

| Variable | Purpose |
|---|---|
| `VITE_APP_NAME` | Display name in the client |

Never put secrets in `VITE_*`.

## Worker vars (`wrangler.jsonc` `vars`)

| Variable | Purpose |
|---|---|
| `APP_NAME` | Health payload / Worker display name |
| `ENVIRONMENT` | `development` prints magic links. Anything else, including unset, sends mail |
| `AUTH_EMAIL_FROM` | From address for sign-in email |

## Worker secrets

| Secret | Purpose |
|---|---|
| `RESEND_API_KEY` | Resend API key for sign-in email outside development |
| `STRIPE_SECRET_KEY` | Stripe secret key for Checkout and the Customer Portal |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `STRIPE_PRICE_MONTHLY` | Monthly Pro price id ($2.99) |
| `STRIPE_PRICE_SIX_MONTH` | Six-month Pro price id ($15) |
| `STRIPE_PRICE_YEARLY` | Yearly Pro price id ($25) |

Never put these secrets in `wrangler.jsonc`, source, or `.dev.vars.example`.

Local Worker-only files: copy `.dev.vars.example` → `.dev.vars` (gitignored) and set `ENVIRONMENT=development`. Production: `npx wrangler secret put RESEND_API_KEY`.

## D1

Binding `DB`, database `fsn-accounts`. Migrations live in `worker/db/migrations`. Apply them locally with `npx wrangler d1 migrations apply fsn-accounts --local`. Do not apply `--remote` until the accounts release.

## Rate limit bindings

Configured in `wrangler.jsonc` `ratelimits` (not env vars): `API_RATE_LIMIT`, `HEAVY_RATE_LIMIT`.
