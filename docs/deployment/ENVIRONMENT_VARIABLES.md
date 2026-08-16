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

## Worker secrets

None required. Sleeper is a public API.

Local Worker-only files: copy `.dev.vars.example` → `.dev.vars` (gitignored). Production secrets, if added later: `npx wrangler secret put NAME`.

## Rate limit bindings

Configured in `wrangler.jsonc` `ratelimits` (not env vars): `API_RATE_LIMIT`, `HEAVY_RATE_LIMIT`.
