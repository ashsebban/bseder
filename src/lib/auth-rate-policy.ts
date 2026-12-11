import { createHmac } from "node:crypto";

export const AUTH_RATE_POLICIES = {
  login: { perAccount: 8, global: 600, windowMs: 15 * 60_000 },
  signup: { perAccount: 3, global: 80, windowMs: 60 * 60_000 },
  resetRequest: { perAccount: 3, global: 120, windowMs: 60 * 60_000 },
  resetSubmit: { perAccount: 8, global: 300, windowMs: 15 * 60_000 },
} as const;

export type AuthRateAction = keyof typeof AUTH_RATE_POLICIES;

export function rateBucket(action: AuthRateAction, subject: string | null, now: number, secret: string) {
  const policy = AUTH_RATE_POLICIES[action];
  const start = Math.floor(now / policy.windowMs) * policy.windowMs;
  const identity = subject === null ? ["global"] : ["account", subject.trim().toLowerCase()];
  const key = createHmac("sha256", secret)
    .update(JSON.stringify([action, start, ...identity]))
    .digest("hex");
  return { key, expiresAt: new Date(start + policy.windowMs), limit: subject === null ? policy.global : policy.perAccount };
}

export function rateAllowed(attempts: number, limit: number): boolean {
  return Number.isSafeInteger(attempts) && attempts >= 1 && attempts <= limit;
}
