import { indexClientIds } from "../../../lib/scoped-client-id";

/** A stored assignment row (deleted rows included: they still hold their goal + day). */
export type StoredAssignmentRow = { id: string; clientId: string | null; goalId: string; date: string };
/** An assignment from the client snapshot, with its goal already resolved to the database id. */
export type IncomingAssignmentRef = { id: string; goalId: string; date: string };

export type AssignmentRowPlan =
  | { ok: true; rowIds: Map<string, string>; reused: Set<string> }
  | { ok: false; reason: string };

const slotKey = (goalId: string, date: string) => `${goalId}|${date}`;

/**
 * Decide which database row each incoming assignment is written to.
 *
 * - Ids the server already knows keep their row.
 * - A new id takes over a row on the same goal and day that no incoming
 *   assignment owns (usually a deleted one, e.g. a re-check after an undo or a
 *   second device), so the table doesn't fill up with dead rows.
 * - Otherwise it gets a new row. A goal can have several rows on one day.
 */
export function planAssignmentRows(
  incoming: readonly IncomingAssignmentRef[],
  stored: readonly StoredAssignmentRow[],
  newId: () => string,
): AssignmentRowPlan {
  const byClientId = indexClientIds(stored);
  const bySlot = new Map<string, StoredAssignmentRow[]>();
  for (const row of stored) {
    const key = slotKey(row.goalId, row.date);
    bySlot.set(key, [...(bySlot.get(key) ?? []), row]);
  }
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
    const free = bySlot.get(slotKey(a.goalId, a.date))?.find(row => !claimed.has(row.id));
    if (free) {
      rowIds.set(a.id, free.id);
      claimed.add(free.id);
      reused.add(free.id);
    } else {
      rowIds.set(a.id, newId());
    }
  }
  return { ok: true, rowIds, reused };
}
