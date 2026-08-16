# Operations Runbook

## Deploy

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
- Secrets (none required today): `npx wrangler secret put NAME`

See [deployment/ENVIRONMENT_VARIABLES.md](./deployment/ENVIRONMENT_VARIABLES.md).

## Health

- UI: `/technical-status` (not linked in chrome; ops only)
- API: `GET /api/health`
