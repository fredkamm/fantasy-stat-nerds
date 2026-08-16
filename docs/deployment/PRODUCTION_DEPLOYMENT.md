# Production Deployment

Production is a Cloudflare Worker (`fantasy-stat-nerds`) plus static SPA assets via `@cloudflare/vite-plugin`. There is no application database and no migration step.

## Prerequisites

- Cloudflare account on **Workers Paid** (Free cannot finish multi-season league assemblies)
- Wrangler login: `npx wrangler login`
- Runtime → Cache **Enabled** (also set as `cache.enabled` in `wrangler.jsonc`)

## Deploy

```bash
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

See [ROLLBACK.md](./ROLLBACK.md) if a release is bad.
