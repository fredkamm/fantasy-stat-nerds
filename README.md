# Fantasy Stat Nerds

Accountless, read-only **Sleeper NFL fantasy football** statistics companion. Enter a Sleeper username, pick a league, and explore historical analytics Sleeper does not surface well (head-to-head, playoffs, ownership, drafts, and more).

## Stack (locked)

- React + Vite + TypeScript + React Router
- Tailwind CSS (design tokens / CSS variables)
- Cloudflare Workers API (`/api/*`) via `@cloudflare/vite-plugin`
- No application database; no user accounts

## Quick start

```bash
npm install
npm run dev
```

Local app: [http://localhost:3000](http://localhost:3000)

Useful scripts: `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `format`, `deploy`.

## Repository status

Phase **02** complete: design system, responsive shells, and mock product pages (fixture data only). Phase **03** adds the typed Sleeper API client.

## Documentation

- [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md)
- [docs/CURRENT_STATUS.md](./docs/CURRENT_STATUS.md)
- [docs/architecture/SYSTEM_OVERVIEW.md](./docs/architecture/SYSTEM_OVERVIEW.md)

Work proceeds **one phase at a time**.
