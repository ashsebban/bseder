"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import { clientIp } from "@/lib/auth-rate-policy";
import { isValidEmailInput } from "@/lib/auth-security";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";

const MAX_KEPT = 1000; // so a flood of junk can't fill the database
const input = z.object({ email: z.string().max(254), message: z.string().trim().min(1).max(3000), website: z.string().max(500) });

export async function sendMessage(values: unknown): Promise<{ error?: string }> {
  const parsed = input.safeParse(values);
  if (!parsed.success) return { error: "Write a message of up to 3,000 letters." };
  const { message, website } = parsed.data;
  if (website) return {}; // people don't see this box; only bots fill it in
  if (!isValidEmailInput(parsed.data.email)) return { error: "Check the email address, so we can write back." };
  const email = parsed.data.email.trim().toLowerCase();
  if (!(await consumeAuthAttempt("contact", email, clientIp(await headers())))) return { error: "That’s a lot of messages. Please try again in an hour." };
  if (await db.contactMessage.count() >= MAX_KEPT) return { error: "We can’t take messages right now. Please try again tomorrow." };
  await db.contactMessage.create({ data: { email, message } });
  return {};
}

export async function deleteMessage(id: unknown): Promise<{ error?: string }> {
  if (!(await getCurrentActiveUser())?.user.isAdmin) return { error: "Only admins can change this." };
  if (typeof id !== "string") return { error: "That didn’t work." };
  await db.contactMessage.deleteMany({ where: { id } });
  return {};
}
