import { canonical } from "./sync-reconcile";
import type { Goal } from "../features/goals/types/goal";
import type { DayAssignment } from "../features/planner/lib/day-assignment-store";

type TrackerRow = Goal | DayAssignment;
type Snapshot<T> = { base: T[] | null; local: T[]; server: T[] };
export type TrackerSnapshot = {
  goals: Snapshot<Goal>;
  assignments: Snapshot<DayAssignment>;
};

const sorted = (values?: string[]) =>
  values?.length ? [...new Set(values)].sort() : undefined;
// Compare the persisted meaning. Ignore ordering of sets and server audit
// fields, but retain original objects when choosing the server record.
function comparable<T extends TrackerRow>(row: T): T {
  if ("goalId" in row)
    return {
      ...row,
      occurrenceDate:
        row.occurrenceDate === row.date ? undefined : row.occurrenceDate,
      skipped: row.skipped || undefined,
      markedMissed: row.markedMissed || undefined,
      completedAfterWindow: row.completedAfterWindow || undefined,
    };
  const individual = sorted(row.excludes?.individual ?? row.exclusions);
  const categories = sorted(row.excludes?.categories);
  return {
    ...row,
    userId: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    exclusions: undefined,
    excludes: individual || categories ? { individual, categories } : undefined,
    failureMode:
      row.failureMode ??
      (row.killOnMiss || row.ifUnfinished === "kill-streak"
        ? "kill_streak"
        : row.ifUnfinished === "track-failure"
          ? "punishing"
          : "forgiving"),
    measure: row.measure ?? (row.type === "binary" ? "binary" : "numeric"),
    source:
      row.source ??
      (row.adhoc ? "one_off" : row.presetId ? "preset" : "custom"),
    activeDays: sorted(row.activeDays),
    completedDates: sorted(row.completedDates),
    noGettingAhead: row.noGettingAhead || undefined,
    lockInDays: row.lockInDays || undefined,
    backlog: row.backlog || undefined,
    killOnMiss: row.killOnMiss || undefined,
  };
}
const value = (row?: TrackerRow) => canonical(row && comparable(row));
export function equivalent<T extends TrackerRow>(a: T[], b: T[]) {
  const map = new Map(b.map((r) => [r.id, value(r)]));
  return a.length === b.length && a.every((r) => map.get(r.id) === value(r));
}
/** Whether it was done, skipped or missed, and when. These change together, so they are taken from one side together. */
const OUTCOME = ["completed", "completedAt", "completedAfterWindow", "loggedDate", "skipped", "markedMissed"] as const;

/**
 * Two devices changed the same record. Nobody is asked: whatever was changed on only one side is kept, the
 * device in your hand wins the rest, and something marked done stays done.
 */
function settle<T extends TrackerRow>(before: T | undefined, mine: T, theirs: T): T {
  const old = before && (comparable(before) as unknown as Record<string, unknown>);
  const here = comparable(mine) as unknown as Record<string, unknown>;
  const there = comparable(theirs) as unknown as Record<string, unknown>;
  const same = (a: unknown, b: unknown) => canonical(a) === canonical(b);
  const merged = { ...theirs } as Record<string, unknown>;
  // Without a last-synced copy there is no telling what changed here, so the account's copy stands.
  if (old) for (const k of Object.keys({ ...old, ...here })) if (!same(old[k], here[k])) merged[k] = here[k];
  if ("goalId" in mine) {
    const outcome = (row: Record<string, unknown>) => OUTCOME.map((k) => row[k]);
    const from = old && same(outcome(old), outcome(here)) ? there
      : old && same(outcome(old), outcome(there)) ? here
      : there.completed ? there : here.completed || old ? here : there;
    for (const k of OUTCOME) merged[k] = from[k];
  } else {
    if (old && !same(old.excludes, here.excludes)) merged.exclusions = undefined;
    const [a, b] = [here.completedDates, there.completedDates] as (string[] | undefined)[];
    if (!old || (!same(old.completedDates, a) && !same(old.completedDates, b))) merged.completedDates = sorted([...(a ?? []), ...(b ?? [])]);
  }
  return merged as T;
}

/** Bring this device and the account together. It always has an answer, so syncing never stops to ask. */
export function planTrackerSync(snapshot: TrackerSnapshot) {
  let conflicts = 0;
  function merge<T extends TrackerRow>({ base, local, server }: Snapshot<T>): T[] {
    if (!base && !local.length) return server;
    const b = new Map(base?.map((r) => [r.id, r])),
      l = new Map(local.map((r) => [r.id, r])),
      s = new Map(server.map((r) => [r.id, r]));
    const rows: T[] = [];
    for (const id of new Set([...s.keys(), ...l.keys()])) {
      const before = b.get(id), mine = l.get(id), theirs = s.get(id);
      if (value(mine) === value(theirs)) {
        if (theirs) rows.push(theirs);
        continue;
      }
      // This device has never synced, so something on one side only is new, not deleted. Keep it.
      if (!base && (!mine || !theirs)) {
        rows.push((mine ?? theirs)!);
        continue;
      }
      if (base && value(before) === value(mine)) {
        if (theirs) rows.push(theirs);
        continue;
      }
      if (base && (mine || local.length > 0) && value(before) === value(theirs)) {
        if (mine) rows.push(mine);
        continue;
      }
      conflicts += 1;
      // Deleted on one side and changed on the other: keep it. Deleting again is easy, retyping isn't.
      rows.push(mine && theirs ? settle(before, mine, theirs) : (mine ?? theirs)!);
    }
    return rows;
  }
  // The server derives completedDates from assignments. Resolve each such
  // completion once, using its assignment, and keep any unmatched legacy dates.
  function withoutDerived(goals: Goal[], rows: DayAssignment[]) {
    return goals.map((g) => {
      const derived = new Set(
        rows
          .filter((a) => a.goalId === g.id && a.completed && !a.skipped)
          .map((a) => a.occurrenceDate ?? a.date),
      );
      return {
        ...g,
        completedDates: g.completedDates?.filter((d) => !derived.has(d)),
      };
    });
  }
  const rules = merge<Goal>({
      base:
        snapshot.goals.base && snapshot.assignments.base
          ? withoutDerived(snapshot.goals.base, snapshot.assignments.base)
          : null,
      local: withoutDerived(snapshot.goals.local, snapshot.assignments.local),
      server: withoutDerived(
        snapshot.goals.server,
        snapshot.assignments.server,
      ),
  });
  // Independently created copies of one calendar slot must not produce
  // two rows in the database. Preserve the existing server identity.
  const slot = (a: DayAssignment) => JSON.stringify([a.goalId, a.date]);
  const serverSlots = new Map(
    snapshot.assignments.server.map((a) => [slot(a), a]),
  );
  const existingIds = new Set(
    [...(snapshot.assignments.base ?? []), ...snapshot.assignments.server].map(
      (a) => a.id,
    ),
  );
  const localIds = new Set(snapshot.assignments.local.map((a) => a.id));
  const claimed = new Set<string>();
  const local = snapshot.assignments.local.map((a) => {
    const other = serverSlots.get(slot(a));
    if (!other || existingIds.has(a.id) || localIds.has(other.id) || claimed.has(other.id)) return a;
    claimed.add(other.id);
    return { ...a, id: other.id };
  });
  // An entry whose goal is gone can't be shown anywhere, and a goal can have several entries on one day.
  const ids = new Set(rules.map((g) => g.id));
  const assignments = merge({ ...snapshot.assignments, local }).filter((a) => ids.has(a.goalId));
  const goals = rules.map((g) => ({
    ...g,
    parentGoalId: g.parentGoalId && ids.has(g.parentGoalId) ? g.parentGoalId : undefined,
    completedDates: [
      ...new Set([
        ...(g.completedDates ?? []),
        ...assignments
          .filter((a) => a.goalId === g.id && a.completed && !a.skipped)
          .map((a) => a.occurrenceDate ?? a.date),
      ]),
    ].sort(),
  }));
  return { goals, assignments, conflicts };
}
