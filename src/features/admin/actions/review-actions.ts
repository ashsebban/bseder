"use server";

import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";
import { readReview, type SavedReview } from "../lib/review";
import { toSaved } from "../server/reviews";

const NOT_ALLOWED = { error: "Only admins can change this." };
const MAX_LETTERS = 200_000;
const admin = async () => { const user = (await getCurrentActiveUser())?.user; return user?.isAdmin ? user : null; };

/** Reads the answer again here, so what is saved never depends on what the browser worked out. */
export async function saveReview(pasted: unknown, name: unknown): Promise<{ error: string } | { review: SavedReview }> {
  if (!(await admin())) return NOT_ALLOWED;
  if (typeof pasted !== "string" || typeof name !== "string") return { error: "That didn’t work." };
  if (pasted.length > MAX_LETTERS) return { error: "That’s too long. Paste only the AI’s last answer." };
  const read = readReview(pasted);
  if ("error" in read) return read;
  const { version, limits, filesRead, scores, problems, ...rest } = read;
  const row = await db.codeReview.create({ data: { ...rest, reviewer: name.trim().slice(0, 80) || read.reviewer, promptVersion: version, details: { limits, filesRead, scores, problems } as object } });
  return { review: toSaved(row) };
}

export async function deleteReview(id: unknown): Promise<{ error?: string }> {
  const user = await admin();
  if (!user) return NOT_ALLOWED;
  if (typeof id !== "string") return { error: "That didn’t work." };
  const row = await db.codeReview.findUnique({ where: { id }, select: { reviewer: true, overall: true } });
  // The Log keeps a line, so a score can't disappear without a trace.
  if (row) await db.$transaction([
    db.codeReview.deleteMany({ where: { id } }),
    db.adminEvent.create({ data: { type: "admin-action", userId: user.id, userEmail: user.email, details: `Deleted a code review: ${row.reviewer}, ${row.overall} / 10` } }),
  ]);
  return {};
}
