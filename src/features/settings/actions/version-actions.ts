"use server";

import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { copyPlans } from "@/features/google-calendar/lib/google";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { clientIdentity } from "@/lib/scoped-client-id";
import { db } from "@/lib/db";
import { isOfferedTo } from "@/features/goals/lib/goal-audience";
import { openUndo } from "@/features/settings/lib/version-switch";
import type { Gender } from "@/features/settings/types/calendar-preferences";

type Version = "male" | "female";
const isVersion = (value: unknown): value is Version => value === "male" || value === "female";

export interface VersionStatus {
  gender: Gender;
  /** Set while the last switch can still be undone. */
  undo: { from: Gender; until: string } | null;
  /** Titles of the goals that a switch would remove. */
  wouldRemove: { male: string[]; female: string[] };
}

export async function getVersionStatus(): Promise<VersionStatus | { error: string }> {
  const current = await getCurrentActiveUser();
  if (!current) return { error: "Please sign in again." };
  const userId = current.user.id;
  const [saved, goals] = await Promise.all([
    db.userPreferences.findUnique({ where: { userId }, select: { gender: true, versionSwitchedAt: true, versionSwitchedFrom: true } }),
    db.goal.findMany({ where: { userId, deletedAt: null }, select: { id: true, clientId: true, title: true } }),
  ]);
  const undo = saved ? openUndo({ at: saved.versionSwitchedAt, from: saved.versionSwitchedFrom }, new Date()) : null;
  const removed = (to: Version) => goals.filter(g => !isOfferedTo(clientIdentity(g), to)).map(g => g.title);
  return {
    gender: isVersion(saved?.gender) ? saved.gender : "unspecified",
    undo: undo && { from: undo.from, until: undo.until.toISOString() },
    wouldRemove: { male: removed("male"), female: removed("female") },
  };
}

/** Changes version and removes the ready-made goals the new one doesn't have. Goals someone made stay. */
export async function switchVersion(to: unknown): Promise<{ error?: string }> {
  if (!isVersion(to)) return { error: "Choose Man or Woman." };
  const current = await getCurrentActiveUser();
  if (!current) return { error: "Please sign in again." };
  const userId = current.user.id;

  await db.$transaction(async (tx) => {
    // The same lock the goals sync takes, so the two can't cross.
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const saved = await tx.userPreferences.findUnique({ where: { userId }, select: { gender: true, versionSwitchedAt: true, versionSwitchedFrom: true } });
    const from = isVersion(saved?.gender) ? saved.gender : "unspecified";
    if (from === to) return;
    const at = new Date();
    // Going back within the day is an undo, whichever button they press.
    if (saved && openUndo({ at: saved.versionSwitchedAt, from: saved.versionSwitchedFrom }, at)?.from === to) {
      await undo(tx, userId, to, saved.versionSwitchedAt!);
      return;
    }
    const goals = await tx.goal.findMany({ where: { userId, deletedAt: null }, select: { id: true, clientId: true } });
    const ids = goals.filter(g => !isOfferedTo(clientIdentity(g), to)).map(g => g.id);
    // This exact time marks what the switch removed, so an undo brings back that and nothing else.
    await tx.assignment.updateMany({ where: { userId, goalId: { in: ids }, deletedAt: null }, data: { deletedAt: at } });
    await tx.goal.updateMany({ where: { userId, id: { in: ids } }, data: { deletedAt: at } });
    const data = { gender: to, versionSwitchedAt: at, versionSwitchedFrom: from };
    await tx.userPreferences.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  });
  after(() => copyPlans(userId));
  return {};
}

export async function undoVersionSwitch(): Promise<{ error?: string }> {
  const current = await getCurrentActiveUser();
  if (!current) return { error: "Please sign in again." };
  const userId = current.user.id;
  after(() => copyPlans(userId));
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const saved = await tx.userPreferences.findUnique({ where: { userId }, select: { versionSwitchedAt: true, versionSwitchedFrom: true } });
    const open = saved ? openUndo({ at: saved.versionSwitchedAt, from: saved.versionSwitchedFrom }, new Date()) : null;
    if (!saved?.versionSwitchedAt || !open) return { error: "The 24 hours have passed, so this can’t be undone." };
    await undo(tx, userId, open.from, saved.versionSwitchedAt);
    return {};
  });
}

async function undo(tx: Prisma.TransactionClient, userId: string, gender: Gender, at: Date) {
  await tx.goal.updateMany({ where: { userId, deletedAt: at }, data: { deletedAt: null } });
  await tx.assignment.updateMany({ where: { userId, deletedAt: at }, data: { deletedAt: null } });
  await tx.userPreferences.update({ where: { userId }, data: { gender, versionSwitchedAt: null, versionSwitchedFrom: null } });
}
