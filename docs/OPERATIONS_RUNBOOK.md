# Operations Runbook

## Environments

- Production Worker `fantasy-stat-nerds` on fantasystatnerds.com.
- Staging Worker `fantasy-stat-nerds-staging` on workers.dev. Its own D1 database and rate-limit namespaces.

## Deploy

Staging: `npm run deploy:staging`.

Production: `npm run deploy` from `main` only. Do not run it from `accounts-pro`.

```bash
npx wrangler login   # once
npm run deploy
```

Preview without replacing production: `npm run deploy:preview`.

Details: [deployment/PRODUCTION_DEPLOYMENT.md](./deployment/PRODUCTION_DEPLOYMENT.md).

## Inspect errors

- Dashboard: Workers & Pages → `fantasy-stat-nerds` → Logs / Observability
- Live tail: `npx wrangler tail`

Look for Sleeper 429s, 1101/1102 resource limits, and `rate_limit` 429s from our limiter.

## Force a fresh assembly (development)

There is no “reimport” job. Caches are request-scoped.

- Assembled JSON: add `?fresh=1` to the API URL, or send `Cache-Control: no-cache`
- Example: `/api/leagues/<id>/overview?fresh=1`

Do not expose a UI control that refreshes every Sleeper endpoint.

## Recover a failed “import”

There is no import pipeline. If a league page fails:

1. Retry (Sleeper blips / rate limits).
2. Check `wrangler tail` for upstream errors.
3. Confirm Workers Paid and Cache enabled.
4. If the historical chain is broken, the UI should show partial data + warnings for seasons that did load.

## Roll back

See [deployment/ROLLBACK.md](./deployment/ROLLBACK.md): `npx wrangler rollback`.

## Update environment variables

- Public Vite: `VITE_*` in `.env` (rebuild/deploy).
- Worker vars: `wrangler.jsonc` `vars` then deploy.
- Sign-in email: Cloudflare Email Sending binding `EMAIL`. Onboard the domain once with `npx wrangler email sending enable fantasystatnerds.com`. There is no email API key.
- Turnstile: `TURNSTILE_SECRET_KEY` (Worker secret) and `VITE_TURNSTILE_SITE_KEY` (public, in `.env.production` / `.env.staging` / `.env.development`). The site sends at most 100 sign-in emails per UTC day. Raise that by editing `DAILY_EMAIL_CAP` in `worker/auth/rateLimit.ts`.
- Local accounts database: `npx wrangler d1 migrations apply fsn-accounts --local`

See [deployment/ENVIRONMENT_VARIABLES.md](./deployment/ENVIRONMENT_VARIABLES.md).

## Accounts database

D1 binding `DB` stores users, sessions, magic-link hashes, Sleeper links, and billing rows. It does not store league history.

- Production database: `fsn-accounts`.
- Staging database: `fsn-accounts-staging`.

Always migrate staging first. Pass `-c wrangler.jsonc` so Wrangler does not pick up a redirected `dist/` config.

```bash
npx wrangler d1 migrations list fsn-accounts-staging --remote --env staging -c wrangler.jsonc
npx wrangler d1 migrations apply fsn-accounts-staging --remote --env staging -c wrangler.jsonc
npx wrangler d1 migrations list fsn-accounts --remote -c wrangler.jsonc
npx wrangler d1 migrations apply fsn-accounts --remote -c wrangler.jsonc
```

Production apply includes `0004_email_daily_cap` and `0005_sign_in_code`.

## Secrets

Sign-in email uses the `EMAIL` binding on both Workers. It also requires `TURNSTILE_SECRET_KEY` outside local development. Staging:

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY --env staging -c wrangler.jsonc
```

Production, only after you say go production:

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY -c wrangler.jsonc
```

The public site key is `VITE_TURNSTILE_SITE_KEY`. A UTC daily cap of 100 sign-in emails is stored in `email_daily_sends`. Raise it by editing `DAILY_EMAIL_CAP` in `worker/auth/rateLimit.ts`.

Parked until Pro is turned on: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_SIX_MONTH`, `STRIPE_PRICE_YEARLY`. Do not set them while `PRO_BILLING_ENABLED` is `"false"`.

## Flip the Pro switch

Edit `PRO_BILLING_ENABLED` in `wrangler.jsonc` for the environment you are deploying, then deploy that environment. `"true"` shows the paywall and billing routes. `"false"` hides them and billing routes return 404. Existing D1 `plan` and `billing` rows are kept.

## Delete an account on request

There is no self-serve delete. Cascades to sessions, sleeper_links, and billing.

```bash
npx wrangler d1 execute fsn-accounts --remote -c wrangler.jsonc --command "DELETE FROM users WHERE email = '<lowercased email>'"
```

## Email troubleshooting

`POST /api/auth/magic-link` returns 503 `email_unavailable` when the `EMAIL` binding is missing or Cloudflare rejects the send. Check Email Sending for `fantasystatnerds.com` in the Cloudflare dashboard.

## Health

- UI: `/technical-status` (not linked in chrome; ops only)
- API: `GET /api/health`
