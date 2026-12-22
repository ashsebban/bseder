import { db } from "@/lib/db";
import { rateBucket, rateAllowed, type AuthRateAction } from "@/lib/auth-rate-policy";

// MySQL atomic increments serialize concurrent attempts across all replicas.
// Both the account's budget and the visitor's IP budget must allow the attempt.
export async function consumeAuthAttempt(action: AuthRateAction, account: string, ip: string): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;
  const now = Date.now();
  const buckets = [rateBucket(action, "ip", ip, now, secret), rateBucket(action, "account", account, now, secret)];
  try {
    const allowed = await db.$transaction(async (tx) => {
      for (const bucket of buckets) {
        await tx.$executeRaw`
          INSERT INTO auth_rate_buckets (bucket_key, attempts, expires_at)
          VALUES (${bucket.key}, 1, ${bucket.expiresAt})
          ON DUPLICATE KEY UPDATE attempts = LEAST(attempts + 1, ${bucket.limit + 1})
        `;
        const row = await tx.authRateBucket.findUnique({ where: { bucketKey: bucket.key }, select: { attempts: true } });
        if (!row || !rateAllowed(row.attempts, bucket.limit)) return false;
      }
      return true;
    });
    // Opportunistically remove expired buckets in bounded batches, outside the lock transaction.
    if (Math.random() < 0.02) {
      await db.$executeRaw`DELETE FROM auth_rate_buckets WHERE expires_at < CURRENT_TIMESTAMP(3) LIMIT 500`.catch(() => undefined);
    }
    return allowed;
  } catch {
    // Fail closed if the database or required migration is unavailable.
    console.warn("[auth] rate limiter unavailable");
    return false;
  }
}
