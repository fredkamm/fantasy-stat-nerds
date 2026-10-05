# Environment Variables

## Browser (`VITE_*`)

Copy `.env.example` → `.env` for local Vite. These values are public.

| Variable | Purpose |
|---|---|
| `VITE_APP_NAME` | Display name in the client |
| `VITE_TURNSTILE_SITE_KEY` | Public Cloudflare Turnstile site key. `.env.development` uses the always-pass test key `1x00000000000000000000AA`. `.env.staging` and `.env.production` use the real site key |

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
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret. Required on staging and production before sign-in email sends. Missing secret returns 503 `email_unavailable`. Development (`ENVIRONMENT=development`) skips the check. `.dev.vars.example` holds the always-pass test secret only |

Never put production secrets in `wrangler.jsonc` or source. The Turnstile test secret in `.dev.vars.example` is Cloudflare's public always-pass key, not a real secret.

Sign-in sends are capped at 100 emails per UTC day for the whole site (`email_daily_sends`). Raise that cap by editing `DAILY_EMAIL_CAP` in `worker/auth/rateLimit.ts`. Per email the limit is 3 per hour; per IP it is 5 per hour.

Set the Turnstile secret with Wrangler. Staging:

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY --env staging -c wrangler.jsonc
```

Production, only after you say go production (no `--env`):

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY -c wrangler.jsonc
```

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
