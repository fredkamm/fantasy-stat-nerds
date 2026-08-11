# Sleeper Error Handling

## Error types

| Class | Code | Typical trigger |
|---|---|---|
| `SleeperNotFoundError` | `not_found` | HTTP 404, or JSON `null` body (common for unknown users with HTTP 200) |
| `SleeperRateLimitError` | `rate_limit` | HTTP 429 after retries exhausted |
| `SleeperValidationError` | `validation` | Non-JSON body or Zod schema failure |
| `SleeperUnavailableError` | `unavailable` | HTTP 5xx after retries exhausted |
| `SleeperRequestError` | `request` | Timeout/abort after retries, or other transport failures |

## Retry policy

- Retries: transient failures only (429, 5xx, timeouts/aborts)
- **No retry** on permanent not-found (404 / null body)
- Exponential backoff from `retryBaseMs` (default 250ms)
- Default `maxRetries`: 2
- Default timeout: 12s per attempt (`AbortController`)

## Logging

HTTP helper logs safe metadata only:

- endpoint label
- status
- durationMs
- attempt

Do not log full player catalogs or auth material (none required today).

## Browser exposure

Worker routes must map errors through `toPublicSleeperError()`:

- returns `{ error, message, endpoint? }`
- never includes stacks, raw upstream bodies, or internal cause dumps

Example probe: `GET /api/sleeper/user/:username` uses this mapping.
