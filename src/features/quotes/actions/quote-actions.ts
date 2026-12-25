"use server";

import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";
import { QUOTES } from "../content/quotes";
import { STATUSES, wordingOf } from "../lib/tags";

/** `wording` is what the admin was looking at, so nobody approves words they haven't seen. */
export async function tagQuote(id: unknown, status: unknown, wording: unknown, rabbi?: unknown): Promise<{ error?: string }> {
  if (!(await getCurrentActiveUser())?.user.isAdmin) return { error: "Only admins can change this." };
  const quote = QUOTES.find(q => q.id === id);
  if (!quote || typeof status !== "string" || !(STATUSES as readonly string[]).includes(status)) return { error: "That didn’t work." };
  if (wording !== wordingOf(quote)) return { error: "This quote was just changed. Refresh the page to see it." };
  const confirmedBy = status === "confirmed" && typeof rabbi === "string" ? rabbi.trim().slice(0, 120) : "";
  if (status === "confirmed" && !confirmedBy) return { error: "Write who confirmed it." };
  if (status === "unreviewed") await db.quoteTag.deleteMany({ where: { quoteId: quote.id } });
  else {
    const data = { status, wording, confirmedBy: confirmedBy || null };
    await db.quoteTag.upsert({ where: { quoteId: quote.id }, create: { quoteId: quote.id, ...data }, update: data });
  }
  return {};
}
