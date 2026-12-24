"use server";

import bcrypt from "bcryptjs";
import { isValidPasswordInput } from "@/lib/auth-security";
import { auth } from "@/lib/auth";
import { passwordVersionProof } from "@/lib/password-version";
import { calendarPreferencesInput, profileNameInput } from "@/features/settings/lib/settings-input";
import { db } from "@/lib/db";
import { disconnect } from "@/features/google-calendar/lib/google";
import { eraseUser, findActiveUserById } from "@/lib/active-user";

// ─── Update Profile ────────────────────────────────────────────────────────
export async function updateProfile(
  displayName: string,
): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated." };
  const name = profileNameInput.safeParse(displayName);
  if (!name.success) return { error: "Enter a name of 1 to 100 characters." };
  const user = await findActiveUserById(session.user.id);
  if (!user) return { error: "Account not found." };

  await db.user.update({
    where: { id: user.id },
    data: { displayName: name.data },
  });
  return {};
}

// ─── Change Password ────────────────────────────────────────────────────────
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ error?: string; keepSignedIn?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated." };
  if (!isValidPasswordInput(newPassword)) return { error: "Use at least 12 characters and at most 72 UTF-8 bytes." };

  const user = await findActiveUserById(session.user.id);
  if (!user) return { error: "Account not found." };

  if (user.passwordHash) {
    if (!isValidPasswordInput(currentPassword, false)) return { error: "Enter your current password." };
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) return { error: "Current password is incorrect." };
  }

  // Changing the password signs out every other device that is signed in to this account.
  const newHash = await bcrypt.hash(newPassword, 12);
  const updated = await db.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash, passwordVersion: { increment: 1 } },
    select: { passwordVersion: true },
  });
  // This device keeps its login: the page passes this server-made proof to the auth library's
  // update(), which moves its login to the new password version. (Updating the cookie here instead
  // would make Next.js re-render the page with the old cookie, which is no longer accepted.)
  return { keepSignedIn: passwordVersionProof(user.id, updated.passwordVersion) ?? undefined };
}

// ─── Update Calendar Preferences ───────────────────────────────────────────
export async function updateCalendarPreferences(
  prefs: Partial<{
    locationKey: string;
    nusach: string;
    havdalahMode: string;
    observanceLevel: string;
    gender: string;
    timeFormat: string;
    showHebrewDates: boolean;
    weekStartsOn: number;
    defaultView: string;
    showParsha: boolean;
    showRoshChodesh: boolean;
    showModernHolidays: boolean;
    showOutsideMonthDays: boolean;
    havdalahOpinion: string;
    timelineSnapMins: number;
    timelineDefaultDurationMins: number;
    showHebrewDatesOnGoals: boolean;
    hebrewDateFormat: string;
    hebrewDateIncludeYear: boolean;
    customLocation: { label: string; lat: number; lng: number; tzid: string } | null;
    missedBehavior: string;
  }>,
): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated." };
  // Only known settings with allowed values reach the database (never nested writes).
  const parsed = calendarPreferencesInput.safeParse(prefs);
  if (!parsed.success) return { error: "Those settings could not be saved." };
  const user = await findActiveUserById(session.user.id);
  if (!user) return { error: "Account not found." };

  // An app left open from before may still send gender. Only switchVersion changes it.
  const { customLocation, gender: _gender, ...rest } = parsed.data;
  const data = {
    ...rest,
    ...(customLocation !== undefined && {
      customLocationLabel: customLocation?.label ?? null,
      customLocationLat: customLocation?.lat ?? null,
      customLocationLng: customLocation?.lng ?? null,
      customLocationTzid: customLocation?.tzid ?? null,
    }),
  };
  await db.userPreferences.upsert({
    where: { userId: user.id },
    create: { ...data, userId: user.id },
    update: data,
  });
  return {};
}

// ─── Delete Account ─────────────────────────────────────────────────────────
export async function deleteAccount(): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated." };
  const user = await findActiveUserById(session.user.id);
  if (!user) return { error: "Account not found." };

  try {
    await disconnect(user.id); // also tells Google to cancel our access
    await eraseUser(user.id);
  } catch (error) {
    console.error("[account] delete failed", error);
    return { error: "Your account wasn’t deleted. Please try again." };
  }
  return {};
}
