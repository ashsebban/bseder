"use server";
// Server actions for auth operations that require direct DB access.
// Sign-in and Google OAuth are handled by NextAuth's built-in routes.

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { isValidPasswordInput, isValidEmailInput, hashResetToken } from "@/lib/auth-security";
import { db } from "@/lib/db";
import { headers } from "next/headers";
import { after } from "next/server";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import { clientIp } from "@/lib/auth-rate-policy";
import { sendPasswordResetEmail } from "@/lib/mail";
import {
  findActiveUserByEmail,
  normalizeEmail,
  releaseDeletedEmailIfNeeded,
} from "@/lib/active-user";

// ─── Sign Up ─────────────────────────────────────────────────────────────────
export async function signUpWithEmail(
  displayName: string,
  email: string,
  password: string,
  inviteCode?: string,
): Promise<{ error?: string }> {
  if (!isValidEmailInput(email) || typeof displayName !== "string" || !displayName.trim() || displayName.length > 100) {
    return { error: "All fields are required." };
  }
  if (!isValidPasswordInput(password)) {
    return { error: "Use at least 12 characters and at most 72 UTF-8 bytes." };
  }
  const normalizedEmail = normalizeEmail(email);

  if (!(await consumeAuthAttempt("signup", normalizedEmail, clientIp(await headers())))) return { error: "Unable to create an account right now. Please try again later." };
  const expectedInvite = process.env.BETA_INVITE_CODE;
  if (process.env.BETA_INVITE_ONLY === "true" || expectedInvite) {
    const supplied = typeof inviteCode === "string" && inviteCode.length <= 256 ? inviteCode : "";
    if (!expectedInvite || !crypto.timingSafeEqual(crypto.createHash("sha256").update(supplied).digest(), crypto.createHash("sha256").update(expectedInvite).digest())) {
      return { error: "A valid beta invitation code is required." };
    }
  }
  await releaseDeletedEmailIfNeeded(normalizedEmail);
  const existing = await findActiveUserByEmail(normalizedEmail);
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await db.user.create({
    data: {
      email: normalizedEmail,
      displayName,
      passwordHash,
      onboardingComplete: false,
    },
  });

  await db.adminEvent.create({
    data: {
      type: "signup",
      userEmail: normalizedEmail,
      details: "Email/password signup",
    },
  });

  return {};
}

// ─── Forgot Password ──────────────────────────────────────────────────────────
export async function requestPasswordReset(
  email: string,
): Promise<{ error?: string }> {
  // Do not issue reset tokens when email delivery or the canonical URL is unavailable.
  if (!isValidEmailInput(email) || !process.env.RESEND_API_KEY || !process.env.NEXTAUTH_URL) return {};
  // Always return success even if email not found — prevents email enumeration
  const normalizedEmail = normalizeEmail(email);
  if (!(await consumeAuthAttempt("resetRequest", normalizedEmail, clientIp(await headers())))) return {};
  // The rest runs after the reply is sent, so its speed doesn't tell which emails have accounts.
  after(() => sendReset(normalizedEmail).catch((error) => console.error("[auth] password reset email failed", error)));
  return {};
}

async function sendReset(normalizedEmail: string) {
  const user = await findActiveUserByEmail(normalizedEmail);
  if (!user) return;

  // Delete any existing token for this email first
  await db.verificationToken.deleteMany({ where: { identifier: normalizedEmail } });

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db.verificationToken.create({
    data: { identifier: normalizedEmail, token: hashResetToken(token), expires },
  });

  const resetUrl = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/reset-password?token=${token}&email=${encodeURIComponent(normalizedEmail)}`;
  await sendPasswordResetEmail(normalizedEmail, resetUrl);

  await db.adminEvent.create({
    data: { type: "password-reset", userEmail: normalizedEmail, details: "Reset email sent" },
  });
}

// ─── Reset Password ───────────────────────────────────────────────────────────
export async function resetPassword(
  email: string,
  token: string,
  newPassword: string,
): Promise<{ error?: string }> {
  if (!isValidEmailInput(email) || typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return { error: "Invalid or expired reset link." };
  const normalizedEmail = normalizeEmail(email);
  if (!isValidPasswordInput(newPassword)) return { error: "Use at least 12 characters and at most 72 UTF-8 bytes." };
  if (!(await consumeAuthAttempt("resetSubmit", normalizedEmail, clientIp(await headers())))) return { error: "Unable to reset password right now. Please try again later." };
  const tokenHash = hashResetToken(token);

  const record = await db.verificationToken.findFirst({
    where: { identifier: normalizedEmail, token: tokenHash },
  });

  if (!record) return { error: "Invalid or expired reset link." };
  if (record.expires < new Date()) {
    await db.verificationToken.deleteMany({ where: { identifier: normalizedEmail, token: tokenHash } });
    return { error: "This reset link has expired. Please request a new one." };
  }

  const user = await findActiveUserByEmail(normalizedEmail);
  if (!user) {
    await db.verificationToken.deleteMany({ where: { identifier: normalizedEmail, token: tokenHash } });
    return { error: "Invalid or expired reset link." };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const consumed = await db.$transaction(async (tx) => {
    const deleted = await tx.verificationToken.deleteMany({ where: { identifier: normalizedEmail, token: tokenHash, expires: { gt: new Date() } } });
    if (deleted.count !== 1) return false;
    // A reset signs out every device that was signed in to this account.
    await tx.user.update({ where: { id: user.id, deletedAt: null }, data: { passwordHash, passwordVersion: { increment: 1 } } });
    return true;
  });
  if (!consumed) return { error: "Invalid or expired reset link." };

  return {};
}
