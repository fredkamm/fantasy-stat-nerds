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
| `ENVIRONMENT` | `development` prints magic links and skips email. Never set this on a deployed Worker. Staging uses `staging`. Production uses `production` |
| `AUTH_EMAIL_FROM` | From address for sign-in email |
| `PRO_BILLING_ENABLED` | Default `"false"`. `"true"` enables the paywall and billing routes |

## Worker secrets

| Secret | Purpose |
|---|---|
| `STRIPE_SECRET_KEY` | Parked; not needed while the switch is off. Stripe secret key for Checkout and the Customer Portal |
| `STRIPE_WEBHOOK_SECRET` | Parked; not needed while the switch is off. Stripe webhook signing secret |
| `STRIPE_PRICE_MONTHLY` | Parked; not needed while the switch is off. Monthly Pro price id ($2.99) |
| `STRIPE_PRICE_SIX_MONTH` | Parked; not needed while the switch is off. Six-month Pro price id ($15) |
| `STRIPE_PRICE_YEARLY` | Parked; not needed while the switch is off. Yearly Pro price id ($25) |

Never put these secrets in `wrangler.jsonc`, source, or `.dev.vars.example`.

Local Worker-only files: copy `.dev.vars.example` → `.dev.vars` (gitignored) and set `ENVIRONMENT=development`. Sign-in email is the `EMAIL` binding (`send_email` in `wrangler.jsonc`), not a secret. Onboard the domain once with `npx wrangler email sending enable fantasystatnerds.com`.

## Staging

`wrangler.jsonc` `env.staging` is a separate Worker, `fantasy-stat-nerds-staging`, on workers.dev. Build it with `npm run deploy:staging` (loads `.env.staging`, which sets `CLOUDFLARE_ENV=staging`).

Staging has its own D1 database `fsn-accounts-staging` and its own rate-limit namespaces (`91003`, `91004`). It does not inherit production `vars`, `d1_databases`, `ratelimits`, or `routes`.

## D1

Binding `DB`. Migrations live in `worker/db/migrations`.

Local: `npx wrangler d1 migrations apply fsn-accounts --local`.

Remote, staging first, always with `-c wrangler.jsonc`:

```bash
npx wrangler d1 migrations apply fsn-accounts-staging --remote --env staging -c wrangler.jsonc
npx wrangler d1 migrations apply fsn-accounts --remote -c wrangler.jsonc
```

## Rate limit bindings

Configured in `wrangler.jsonc` `ratelimits` (not env vars): `API_RATE_LIMIT`, `HEAVY_RATE_LIMIT`. Production namespaces are `91001` and `91002`. Staging namespaces are `91003` and `91004`.
