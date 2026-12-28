import { canonical, reconcile } from "./sync-reconcile";
import type { Goal } from "../features/goals/types/goal";
import type { DayAssignment } from "../features/planner/lib/day-assignment-store";

type TrackerRow = Goal | DayAssignment;
type Snapshot<T> = { base: T[] | null; local: T[]; server: T[] };
export type TrackerSnapshot = {
  goals: Snapshot<Goal>;
  assignments: Snapshot<DayAssignment>;
};
export type Choices = Record<string, "local" | "server">;
export type Difference = {
  key: string;
  label: string;
  local: string;
  server: string;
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
function explain(row: TrackerRow | undefined, other: TrackerRow | undefined) {
  if (!row) return "No entry";
  const summary =
    "goalId" in row
      ? [
          row.completed
            ? "Done"
            : row.markedMissed
              ? "Missed"
              : row.skipped
                ? "Skipped"
                : "Planned",
          row.scheduledTime,
          row.loggedDate,
          row.completedAt,
          row.durationMins ? row.durationMins + " min" : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : [
          row.title,
          row.status,
          row.cadence,
          (row.completedDates?.length ?? 0) + " recorded",
        ].join(" · ");
  if (!other) return summary;
  const mine = comparable(row) as unknown as Record<string, unknown>,
    theirs = comparable(other) as unknown as Record<string, unknown>;
  const fields = Object.keys({ ...mine, ...theirs }).filter(
    (k) => canonical(mine[k]) !== canonical(theirs[k]),
  );
  return [
    summary,
    ...fields.map((k) => {
      const label = k.replace(/[A-Z]/g, (c) => " " + c.toLowerCase());
      const v = mine[k];
      if (k === "completedDates" && Array.isArray(v)) {
        const dates = v.filter(
          (d) => !(theirs[k] as string[] | undefined)?.includes(d),
        );
        return "Extra dates · " + (dates.join(", ") || "None");
      }
      return (
        label +
        " · " +
        (v == null
          ? "None"
          : typeof v === "object"
            ? JSON.stringify(v)
            : String(v))
      );
    }),
  ].join("\n");
}
export function planTrackerSync(
  snapshot: TrackerSnapshot,
  choices: Choices = {},
) {
  const differences: Difference[] = [];
  const names = new Map(
    [...snapshot.goals.server, ...snapshot.goals.local].map((g) => [
      g.id,
      g.title,
    ]),
  );
  function merge<T extends TrackerRow>(
    { base, local, server }: Snapshot<T>,
    kind: string,
  ): T[] {
    if (!base && !local.length) return server;
    const b = new Map(base?.map((r) => [r.id, r])),
      l = new Map(local.map((r) => [r.id, r])),
      s = new Map(server.map((r) => [r.id, r]));
    const rows: T[] = [];
    for (const id of new Set([...s.keys(), ...l.keys()])) {
      const before = b.get(id),
        mine = l.get(id),
        theirs = s.get(id);
      const item = mine ?? theirs!;
      const key = kind + ":" + id;
      if (value(mine) === value(theirs)) {
        if (theirs) rows.push(theirs);
        continue;
      }
      if (!base && !mine && theirs) {
        rows.push(theirs);
        continue;
      }
      // This device has never synced, and has something the server has never seen (e.g.
      // starter goals saved during onboarding). Keep and upload it: without a last-synced
      // copy there is no sign it was deleted elsewhere, and losing it would be worse.
      if (!base && mine && !theirs) {
        rows.push(mine);
        continue;
      }
      if (base && value(before) === value(mine)) {
        if (theirs) rows.push(theirs);
        continue;
      }
      if (
        base &&
        (mine || local.length > 0) &&
        value(before) === value(theirs)
      ) {
        if (mine) rows.push(mine);
        continue;
      }
      if (before && mine && theirs && !("goalId" in item)) {
        const result = reconcile(
          [comparable(before)],
          [comparable(mine)],
          [comparable(theirs)],
        );
        if (!result.conflict) {
          const merged = { ...theirs } as Record<string, unknown>;
          const localFields = comparable(mine) as unknown as Record<
            string,
            unknown
          >;
          const old = comparable(before) as unknown as Record<string, unknown>;
          for (const k of Object.keys({ ...old, ...localFields }))
            if (canonical(old[k]) !== canonical(localFields[k]))
              merged[k] = localFields[k];
          if (canonical(old.excludes) !== canonical(localFields.excludes))
            merged.exclusions = undefined;
          rows.push(merged as T);
          continue;
        }
      }
      const label =
        "goalId" in item
          ? (names.get(item.goalId) ?? "Calendar entry") + " · " + item.date
          : item.title;
      differences.push({
        key,
        label,
        local: explain(mine, theirs),
        server: explain(theirs, mine),
      });
      const chosen = choices[key] === "local" ? mine : theirs;
      if (chosen) rows.push(chosen);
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
  const rules = merge<Goal>(
    {
      base:
        snapshot.goals.base && snapshot.assignments.base
          ? withoutDerived(snapshot.goals.base, snapshot.assignments.base)
          : null,
      local: withoutDerived(snapshot.goals.local, snapshot.assignments.local),
      server: withoutDerived(
        snapshot.goals.server,
        snapshot.assignments.server,
      ),
    },
    "goal",
  );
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
  const assignments = merge({ ...snapshot.assignments, local }, "entry");
  const goals = rules.map((g) => ({
    ...g,
    completedDates: [
      ...new Set([
        ...(g.completedDates ?? []),
        ...assignments
          .filter((a) => a.goalId === g.id && a.completed && !a.skipped)
          .map((a) => a.occurrenceDate ?? a.date),
      ]),
    ].sort(),
  }));
  const ids = new Set(goals.map((g) => g.id));
  // "Twice a day" can be half done, which is two rows on one day. A yes-or-no goal has one.
  const single = new Set(goals.filter((g) => g.type === "binary").map((g) => g.id));
  const seen = new Set<string>();
  const invalid =
    assignments.some((a) => {
      const k = JSON.stringify([a.goalId, a.date]);
      if (!ids.has(a.goalId) || (single.has(a.goalId) && seen.has(k))) return true;
      seen.add(k);
      return false;
    }) || goals.some((g) => g.parentGoalId && !ids.has(g.parentGoalId));
  return { goals, assignments, differences, invalid };
}
