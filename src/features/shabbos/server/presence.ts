import type { Here } from "../lib/people";

/**
 * Who has a shared plan open right now, and what they are changing. Kept only in memory and forgotten within seconds:
 * nothing about when someone looked is ever saved. Works because the app runs as one server; with more than one,
 * people would just look away more often.
 */
const GONE_AFTER = 20_000;
type Room = Map<string, Here & { at: number }>;
const kept = globalThis as typeof globalThis & { besederPresence?: Map<string, Room> };
const rooms = (kept.besederPresence ??= new Map<string, Room>());

/** Notes where this person is, or that they left. */
export function setHere(ownerId: string, userId: string, here: Here | null, now = Date.now()) {
  const room = rooms.get(ownerId) ?? new Map<string, Here & { at: number }>();
  for (const [id, seen] of room) if (now - seen.at > GONE_AFTER) room.delete(id);
  if (here) room.set(userId, { ...here, at: now }); else room.delete(userId);
  if (room.size) rooms.set(ownerId, room); else rooms.delete(ownerId);
}
export function whereIs(ownerId: string, userId: string, now = Date.now()): Here | null {
  const seen = rooms.get(ownerId)?.get(userId);
  return seen && now - seen.at <= GONE_AFTER ? { place: seen.place, editing: seen.editing } : null;
}
