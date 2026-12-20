import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

// In-memory counters. Used when no database is configured, and as a fallback if the
// shared table is missing or the database is unreachable, so a rate-limit problem
// can never take down the AI features.
const localBuckets = new Map<string, RateLimitBucket>();
let warnedDbFailure = false;

function checkLocal(key: string, limit: number, windowMs: number) {
  const now = Date.now();

  // Keep the map from growing forever on long-lived servers.
  if (localBuckets.size > 5000) {
    for (const [k, b] of localBuckets) if (b.resetAt <= now) localBuckets.delete(k);
  }

  const bucket = localBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    localBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  if (isDatabaseConfigured()) {
    try {
      const pool = getDbPool();
      const result = await pool.query<{ allowed: boolean; retry_after_sec: number }>(
        `INSERT INTO rate_limit_buckets (bucket_key, count, reset_at)
         VALUES ($1, 1, NOW() + ($2::bigint * INTERVAL '1 millisecond'))
         ON CONFLICT (bucket_key) DO UPDATE SET
           count = CASE
             WHEN rate_limit_buckets.reset_at <= NOW() THEN 1
             ELSE rate_limit_buckets.count + 1
           END,
           reset_at = CASE
             WHEN rate_limit_buckets.reset_at <= NOW()
               THEN NOW() + ($2::bigint * INTERVAL '1 millisecond')
             ELSE rate_limit_buckets.reset_at
           END
         RETURNING
           (count <= $3) AS allowed,
           GREATEST(1, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))))::int AS retry_after_sec`,
        [key, windowMs, limit]
      );
      const row = result.rows[0];
      return {
        allowed: row.allowed,
        retryAfterSec: row.allowed ? 0 : Number(row.retry_after_sec),
      };
    } catch (err) {
      if (!warnedDbFailure) {
        warnedDbFailure = true;
        console.error(
          "[EVA RateLimit] Database limiter failed, using in-memory limits. Did you run `npm run db:migrate`?",
          err instanceof Error ? err.message : err
        );
      }
    }
  }

  return checkLocal(key, limit, windowMs);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
