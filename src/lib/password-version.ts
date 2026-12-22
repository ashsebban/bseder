import { createHmac, timingSafeEqual } from "node:crypto";

// Lets the server tell the auth library "this device just changed the password; keep it signed in".
// Only the server can compute this (it needs AUTH_SECRET), so a browser can't forge it to keep a
// stolen login alive after the password was changed elsewhere.
export function passwordVersionProof(userId: string, version: number, secret = process.env.AUTH_SECRET): string | null {
  if (!secret) return null;
  return createHmac("sha256", secret).update(`password-version:${userId}:${version}`).digest("hex");
}

export function isValidPasswordVersionProof(proof: unknown, userId: string, version: number, secret = process.env.AUTH_SECRET): boolean {
  const expected = passwordVersionProof(userId, version, secret);
  if (!expected || typeof proof !== "string" || proof.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(proof), Buffer.from(expected));
}

// A login is still valid if the account exists, isn't deleted, and its password hasn't changed
// since the login was issued. Logins from before this check existed carry no version: treat as 0.
export function loginStillValid(user: { deletedAt: Date | null; passwordVersion: number } | null, tokenVersion: unknown): boolean {
  if (!user || user.deletedAt) return false;
  return user.passwordVersion === (typeof tokenVersion === "number" ? tokenVersion : 0);
}
