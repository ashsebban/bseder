import { createHash } from "node:crypto";

export function isValidEmailInput(value: unknown): value is string {
  return typeof value === "string" && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPasswordInput(value: unknown, newPassword = true): value is string {
  return typeof value === "string" && value.length >= (newPassword ? 12 : 1) && Buffer.byteLength(value, "utf8") <= 72;
}

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
