import { createHmac } from "node:crypto";

// Every limit is per account or per visitor's IP address. There is deliberately no app-wide
// limit: one person sending many wrong passwords must never lock everyone else out.
// perIp is generous so a household, office or school sharing one address isn't blocked.
export const AUTH_RATE_POLICIES = {
  login: { perAccount: 8, perIp: 40, windowMs: 15 * 60_000 },
  signup: { perAccount: 3, perIp: 10, windowMs: 60 * 60_000 },
  resetRequest: { perAccount: 3, perIp: 10, windowMs: 60 * 60_000 },
  resetSubmit: { perAccount: 8, perIp: 30, windowMs: 15 * 60_000 },
  contact: { perAccount: 3, perIp: 6, windowMs: 60 * 60_000 },
} as const;

export type AuthRateAction = keyof typeof AUTH_RATE_POLICIES;
export type AuthRateScope = "account" | "ip";

export function rateBucket(action: AuthRateAction, scope: AuthRateScope, subject: string, now: number, secret: string) {
  const policy = AUTH_RATE_POLICIES[action];
  const start = Math.floor(now / policy.windowMs) * policy.windowMs;
  // Keys are an HMAC, so the table never stores an email address or IP address.
  const key = createHmac("sha256", secret)
    .update(JSON.stringify([action, start, scope, subject.trim().toLowerCase()]))
    .digest("hex");
  return { key, expiresAt: new Date(start + policy.windowMs), limit: scope === "ip" ? policy.perIp : policy.perAccount };
}

export function rateAllowed(attempts: number, limit: number): boolean {
  return Number.isSafeInteger(attempts) && attempts >= 1 && attempts <= limit;
}

// The visitor's IP address as Railway's edge reports it (X-Real-IP), else the first
// X-Forwarded-For entry. If a visitor could fake these headers, they would only escape
// their own IP limit (the per-account limit still applies); they can't fill anyone else's.
// Requests with no usable address share one "unknown" bucket.
export function clientIp(headers: Pick<Headers, "get"> | undefined | null): string {
  const raw = headers?.get("x-real-ip") ?? headers?.get("x-forwarded-for")?.split(",")[0] ?? "";
  const ip = raw.trim();
  return ip.length > 0 && ip.length <= 64 && /^[0-9a-fA-F:.]+$/.test(ip) ? ip : "unknown";
}
