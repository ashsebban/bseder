"use server";

import { randomUUID } from "node:crypto";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";
import { TODOS } from "@/features/admin/content/todos";

type Result = { error?: string };
const MAX_OWN = 200;
const NOT_ALLOWED = { error: "Only admins can change this." };
const isAdmin = async () => Boolean((await getCurrentActiveUser())?.user.isAdmin);

export async function setTodoDone(id: unknown, done: unknown): Promise<Result> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  if (typeof id !== "string" || typeof done !== "boolean") return { error: "That didn’t work." };
  const doneAt = done ? new Date() : null;
  if (TODOS.some(t => t.id === id)) await db.adminChecklistItem.upsert({ where: { id }, create: { id, doneAt }, update: { doneAt } });
  else await db.adminChecklistItem.updateMany({ where: { id }, data: { doneAt } });
  return {};
}

export async function addTodo(title: unknown): Promise<Result & { id?: string }> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  const text = typeof title === "string" ? title.trim() : "";
  if (!text || text.length > 300) return { error: "Write something up to 300 letters long." };
  if (await db.adminChecklistItem.count({ where: { title: { not: null } } }) >= MAX_OWN) return { error: "The list is full. Remove something first." };
  const id = randomUUID();
  await db.adminChecklistItem.create({ data: { id, title: text } });
  return { id };
}

export async function removeTodo(id: unknown): Promise<Result> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  if (typeof id !== "string") return { error: "That didn’t work." };
  await db.adminChecklistItem.deleteMany({ where: { id, title: { not: null } } });
  return {};
}
