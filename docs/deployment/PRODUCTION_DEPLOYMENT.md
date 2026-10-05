# Production Deployment

Production is a Cloudflare Worker (`fantasy-stat-nerds`) plus static SPA assets via `@cloudflare/vite-plugin`. Accounts live in D1 (`fsn-accounts`). Apply remote migrations before the production deploy. Staging (`npm run deploy:staging`) goes first.

## Prerequisites

- Cloudflare account on **Workers Paid** (Free cannot finish multi-season league assemblies)
- Wrangler login: `npx wrangler login`
- Runtime → Cache **Enabled** (also set as `cache.enabled` in `wrangler.jsonc`)

## Deploy

From `main` only, after staging is signed off and `fantasystatnerds.com` is onboarded for Cloudflare Email Sending (`npx wrangler email sending enable fantasystatnerds.com`):

```bash
npx wrangler d1 migrations apply fsn-accounts --remote -c wrangler.jsonc
npm run deploy
```

Preview version without promoting production:

```bash
npm run deploy:preview
```

Public URL: `https://fantasystatnerds.com`  
Workers.dev backup: `https://fantasy-stat-nerds.<subdomain>.workers.dev`

## Verify

- `/` loads
- `/api/health` returns JSON
- Username search → league list → open a multi-season league
- Refresh a nested route such as `/leagues/:id/h2h`
- A sign-in email arrives from `signin@fantasystatnerds.com`
- All five tools load for a signed-in account with Sleeper linked

See [ROLLBACK.md](./ROLLBACK.md) if a release is bad.
