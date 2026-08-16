# Fantasy Stat Nerds

Accountless, read-only **Sleeper NFL fantasy football** statistics companion. Enter a Sleeper username, pick a league, and explore historical analytics Sleeper does not surface well (head-to-head, playoffs, drafts, and more).

## Stack

- React + Vite + TypeScript + React Router
- Tailwind CSS
- Cloudflare Workers API (`/api/*`) via `@cloudflare/vite-plugin`
- No application database; no user accounts

## Quick start

```bash
npm install
npm run dev
```

Local app: [http://localhost:3000](http://localhost:3000)

Useful scripts: `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `format`, `deploy`.

## Status

Browser MVP is live on Cloudflare. See [docs/CURRENT_STATUS.md](./docs/CURRENT_STATUS.md) and [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md).

## Documentation

- [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md)
- [docs/OPERATIONS_RUNBOOK.md](./docs/OPERATIONS_RUNBOOK.md)
- [docs/architecture/SYSTEM_OVERVIEW.md](./docs/architecture/SYSTEM_OVERVIEW.md)
