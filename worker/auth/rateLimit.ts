import { hashToken } from "./tokens";

const SEND_LINK_LIMITS = { perEmail: 3, perIp: 5, windowMs: 3_600_000 } as const;

/** Sign-in emails allowed for the whole site in one UTC day. */
export const DAILY_EMAIL_CAP = 100;

const CLEANUP_LIMIT = 100;

export function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function dayBeforeYesterday(now: number): string {
  return utcDay(now - 2 * 24 * 60 * 60 * 1000);
}

export async function readDailySendCount(db: D1Database, day: string): Promise<number> {
  const row = await db
    .prepare(`SELECT count FROM email_daily_sends WHERE day = ?1`)
    .bind(day)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

export async function incrementDailySendCount(
  db: D1Database,
  day: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO email_daily_sends (day, count) VALUES (?1, 1)
       ON CONFLICT(day) DO UPDATE SET count = count + 1`,
    )
    .bind(day)
    .run();
}

export async function cleanupAuthRows(db: D1Database, now: number): Promise<void> {
  const cutoff = now - SEND_LINK_LIMITS.windowMs;
  await db.batch([
    db
      .prepare(
        `DELETE FROM magic_link_tokens WHERE token_hash IN (
           SELECT token_hash FROM magic_link_tokens WHERE expires_at < ?1 LIMIT ?2
         )`,
      )
      .bind(now, CLEANUP_LIMIT),
    db
      .prepare(
        `DELETE FROM auth_rate_limits WHERE bucket IN (
           SELECT bucket FROM auth_rate_limits WHERE window_start < ?1 LIMIT ?2
         )`,
      )
      .bind(cutoff, CLEANUP_LIMIT),
    db
      .prepare(`DELETE FROM email_daily_sends WHERE day <= ?1`)
      .bind(dayBeforeYesterday(now)),
  ]);
}

type BucketRow = { count: number; window_start: number };

export async function consumeSendAllowance(
  db: D1Database,
  email: string,
  ip: string,
  now: number,
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> {
  const emailBucket = `email:${await hashToken(email)}`;
  const ipBucket = `ip:${ip}`;
  const windowFloor = now - SEND_LINK_LIMITS.windowMs;
  const statement = (bucket: string) =>
    db
      .prepare(
        `INSERT INTO auth_rate_limits (bucket, window_start, count) VALUES (?1, ?2, 1)
         ON CONFLICT(bucket) DO UPDATE SET
           count = CASE WHEN window_start <= ?3 THEN 1 ELSE count + 1 END,
           window_start = CASE WHEN window_start <= ?3 THEN excluded.window_start ELSE window_start END
         RETURNING count, window_start`,
      )
      .bind(bucket, now, windowFloor);

  const [emailResult, ipResult] = await db.batch([
    statement(emailBucket),
    statement(ipBucket),
  ]);
  const emailRow = emailResult.results[0] as BucketRow | undefined;
  const ipRow = ipResult.results[0] as BucketRow | undefined;
  if (!emailRow || !ipRow) {
    throw new Error("Rate limit upsert did not return a row.");
  }

  const tripped: BucketRow[] = [];
  if (emailRow.count > SEND_LINK_LIMITS.perEmail) tripped.push(emailRow);
  if (ipRow.count > SEND_LINK_LIMITS.perIp) tripped.push(ipRow);
  if (tripped.length === 0) return { ok: true };

  const retryAfterSeconds = Math.max(
    ...tripped.map((row) =>
      Math.ceil((row.window_start + SEND_LINK_LIMITS.windowMs - now) / 1000),
    ),
  );
  return { ok: false, retryAfterSeconds: Math.max(1, retryAfterSeconds) };
}

const VERIFY_CODE_LIMITS = { perIp: 10, windowMs: 15 * 60 * 1000 } as const;

export async function consumeVerifyCodeAllowance(
  db: D1Database,
  ip: string,
  now: number,
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> {
  const bucket = `code:${ip}`;
  const windowFloor = now - VERIFY_CODE_LIMITS.windowMs;
  const result = await db
    .prepare(
      `INSERT INTO auth_rate_limits (bucket, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT(bucket) DO UPDATE SET
         count = CASE WHEN window_start <= ?3 THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN window_start <= ?3 THEN excluded.window_start ELSE window_start END
       RETURNING count, window_start`,
    )
    .bind(bucket, now, windowFloor)
    .first<BucketRow>();
  if (!result) throw new Error("Rate limit upsert did not return a row.");
  if (result.count <= VERIFY_CODE_LIMITS.perIp) return { ok: true };
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((result.window_start + VERIFY_CODE_LIMITS.windowMs - now) / 1000),
  );
  return { ok: false, retryAfterSeconds };
}
