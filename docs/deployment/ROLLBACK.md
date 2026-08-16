# Rollback

## Wrangler

List recent versions:

```bash
npx wrangler versions list
```

Roll back to the previous production version:

```bash
npx wrangler rollback
```

Or a specific version id:

```bash
npx wrangler rollback <VERSION_ID>
```

## Dashboard

Workers & Pages → `fantasy-stat-nerds` → Deployments → rollback to a prior version.

## After rollback

Confirm `/api/health` and one league overview. Cache entries may still hold the new payload until TTL expires; use `?fresh=1` once if you need to confirm origin behavior.
