import { indexClientIds } from "../../../lib/scoped-client-id";

/** A stored assignment row (deleted rows included: they still hold their goal + day). */
export type StoredAssignmentRow = { id: string; clientId: string | null; goalId: string; date: string };
/** An assignment from the client snapshot, with its goal already resolved to the database id. */
export type IncomingAssignmentRef = { id: string; goalId: string; date: string };

export type AssignmentRowPlan =
  | { ok: true; rowIds: Map<string, string>; reused: Set<string>; evict: string[] }
  | { ok: false; reason: string };

const slotKey = (goalId: string, date: string) => `${goalId}|${date}`;

/**
 * Decide which database row each incoming assignment is written to.
 *
 * The database allows one row per goal and day, deleted rows included. A client
 * can legitimately send a new id for a goal and day that already has a row (a
 * re-check after the old row was removed, or a second device), so instead of
 * creating a second row we take over the row that already holds that day.
 *
 * - Ids the server already knows keep their row.
 * - A new id takes over the row holding its goal and day, unless another
 *   incoming assignment already owns that row.
 * - A row the snapshot no longer contains, sitting on a day that an incoming
 *   row moves onto, is evicted (the full-replace sync would drop it anyway).
 * - Anything that would still leave two rows on one goal and day is a conflict.
 */
export function planAssignmentRows(
  incoming: readonly IncomingAssignmentRef[],
  stored: readonly StoredAssignmentRow[],
  newId: () => string,
): AssignmentRowPlan {
  const byClientId = indexClientIds(stored);
  const bySlot = new Map(stored.map(row => [slotKey(row.goalId, row.date), row]));
  const rowIds = new Map<string, string>();
  const reused = new Set<string>();
  const claimed = new Set<string>();

  for (const a of incoming) {
    const own = byClientId.get(a.id);
    if (!own) continue;
    if (own.goalId !== a.goalId) return { ok: false, reason: "Assignment goal conflict" };
    rowIds.set(a.id, own.id);
    claimed.add(own.id);
  }
  for (const a of incoming) {
    if (rowIds.has(a.id)) continue;
    const holder = bySlot.get(slotKey(a.goalId, a.date));
    if (holder && !claimed.has(holder.id)) {
      rowIds.set(a.id, holder.id);
      claimed.add(holder.id);
      reused.add(holder.id);
    } else {
      rowIds.set(a.id, newId());
    }
  }

  // Where every row ends up: incoming rows at their new day, the rest where they are.
  const incomingSlots = new Set(incoming.map(a => slotKey(a.goalId, a.date)));
  const evict = stored.filter(row => !claimed.has(row.id) && incomingSlots.has(slotKey(row.goalId, row.date))).map(row => row.id);
  const evicted = new Set(evict);
  const finalSlot = new Map(stored.filter(row => !evicted.has(row.id)).map(row => [row.id, slotKey(row.goalId, row.date)]));
  for (const a of incoming) finalSlot.set(rowIds.get(a.id)!, slotKey(a.goalId, a.date));
  const seen = new Set<string>();
  for (const slot of finalSlot.values()) {
    if (seen.has(slot)) return { ok: false, reason: "Two assignments for the same goal and day" };
    seen.add(slot);
  }
  return { ok: true, rowIds, reused, evict };
}
