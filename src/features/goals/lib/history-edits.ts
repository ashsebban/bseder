import type { Goal } from "../types/goal";
import type { DayAssignment as Row } from "../../planner/lib/day-assignment-store";
import { getAssignmentOccurrenceDate as occurrence } from "../../calendar/lib/goal-day";
import { computePeriodKey } from "../../planner/lib/period-key";
import { addDays, toIsoDate } from "../../../lib/date";
import { DAY_KEYS } from "./goal-applicability";

export type HistoryState = { goals: Goal[]; rows: Row[] };
export type Mark = "done" | "missed" | "exempt" | "clear";
export type Cleanup = "completions" | "sessions" | "missed" | "all";
export const asDay = (iso: string) => new Date(iso + "T12:00:00");
export const exempt = (g: Goal, d: string) =>
  !!g.excludes?.individual?.includes("date:" + d);
export const recurring = (g: Goal) =>
  ["daily", "weekly", "monthly", "yearly"].includes(g.cadence) &&
  !g.endDate &&
  g.id !== "__pre_fast_days__";
export const durable = (rows: Row[]) =>
  rows.filter(
    (a) =>
      !(
        a.generated &&
        !a.scheduledTime &&
        !a.completed &&
        !a.skipped &&
        !a.replacedAutoDate &&
        !a.sessionGroupId &&
        !a.durationMins
      ) &&
      !a.id.startsWith("generated:") &&
      !a.id.startsWith("virtual:"),
  );
export function weeklyDates(goal: Goal, today: Date, page: number) {
  const day = goal.activeDays?.[0] ?? DAY_KEYS[today.getDay()];
  const offset =
    (today.getDay() - DAY_KEYS.indexOf(day as (typeof DAY_KEYS)[number]) + 7) %
    7;
  return Array.from({ length: 4 }, (_, i) =>
    toIsoDate(addDays(today, -offset - 7 * (page * 4 + 3 - i))),
  );
}
/** A goal for one day of the week, such as Havdalah. */
export const isOnceAWeek = (g: Goal) => g.cadence === "weekly" && g.type === "binary" && g.activeDays?.length === 1;
/**
 * The day that counts now for a once-a-week goal: its last one, until the next one comes. On Monday that is
 * last Saturday's Havdalah, not next Saturday's. Undefined when it wasn't due (not started yet, or excused).
 */
export function currentWeekly(goal: Goal, today: Date): string | undefined {
  const date = weeklyDates(goal, today, 0)[3];
  return (goal.startDate && date < goal.startDate) || (goal.endDate && date > goal.endDate) || exempt(goal, date) ? undefined : date;
}
export function records(g: Goal, rows: Row[]) {
  return [
    ...new Set([
      ...(g.completedDates ?? []),
      ...rows
        .filter((a) => a.goalId === g.id && a.completed && !a.skipped)
        .map(occurrence),
    ]),
  ];
}
function exclusions(g: Goal, keys: string[]) {
  return {
    ...g,
    exclusions: keys,
    excludes: { ...g.excludes, individual: keys },
  };
}
function reset(a: Row): Row {
  return {
    ...a,
    completed: false,
    completedAt: undefined,
    loggedDate: undefined,
    completedAfterWindow: undefined,
    durationMins: a.scheduledTime ? a.durationMins : undefined,
    markedMissed: undefined,
  };
}
function keep(a: Row) {
  return (
    a.completed ||
    a.markedMissed ||
    a.scheduledTime ||
    a.skipped ||
    a.replacedAutoDate ||
    a.sessionGroupId ||
    a.targetAmount
  );
}
export function editDay(
  state: HistoryState,
  g: Goal,
  date: string,
  mark: Mark,
  actual: string,
  finish?: string,
  duration?: number,
): HistoryState {
  const rows = durable(state.rows);
  const matching = rows.filter(
    (a) => a.goalId === g.id && occurrence(a) === date && !a.skipped,
  );
  if (matching.length > 1)
    throw Error("This day has multiple sessions. Edit them in the calendar.");
  const previous = matching[0];
  const done = mark === "done";
  const dates = new Set(g.completedDates);
  if (done) dates.add(date);
  else dates.delete(date);
  const keys = (g.excludes?.individual ?? []).filter(
    (k) => k !== "date:" + date,
  );
  if (mark === "exempt") keys.push("date:" + date);
  const next = exclusions({ ...g, completedDates: [...dates].sort() }, keys);
  const remaining = rows.filter((a) => a !== previous);
  const row: Row = previous
    ? reset(previous)
    : {
        id: crypto.randomUUID(),
        goalId: g.id,
        date,
        completed: false,
        periodKey: computePeriodKey(g.cadence, asDay(date)),
      };
  if (done) {
    row.completed = true;
    row.completedAt = finish || row.scheduledTime;
    if (row.scheduledTime) {
      row.durationMins = duration ?? row.durationMins;
    } else {
      row.loggedDate = actual;
      row.durationMins = finish ? duration : undefined;
      if (previous?.loggedDate === actual && previous.completedAt === finish)
        row.completedAfterWindow = previous.completedAfterWindow;
    }
  } else if (mark === "missed") row.markedMissed = true;
  if (keep(row)) {
    if (remaining.some((a) => a.goalId === g.id && a.date === row.date))
      throw Error(
        "Another entry already uses this date. Review it in the calendar.",
      );
    remaining.push(row);
  }
  return {
    goals: state.goals.map((x) => (x.id === g.id ? next : x)),
    rows: remaining,
  };
}

export function clean(
  state: HistoryState,
  ids: string[],
  from: string,
  to: string,
  mode: Cleanup,
) {
  const inRange = (id: string, d: string) =>
    ids.includes(id) && d >= from && d <= to;
  const all = mode === "all",
    clear = all || mode === "completions",
    unschedule = all || mode === "sessions";
  let sessions = 0,
    missed = 0,
    completions = 0,
    exemptions = 0;
  const goals = state.goals.map((g) => {
    if (!ids.includes(g.id)) return g;
    if (clear)
      completions += records(g, state.rows).filter((d) =>
        inRange(g.id, d),
      ).length;
    let next = clear
      ? {
          ...g,
          completedDates: g.completedDates?.filter((d) => !inRange(g.id, d)),
        }
      : g;
    if (all) {
      const keys = g.excludes?.individual ?? [];
      const kept = keys.filter(
        (k) => !k.startsWith("date:") || !inRange(g.id, k.slice(5)),
      );
      exemptions += keys.length - kept.length;
      if (kept.length !== keys.length) next = exclusions(next, kept);
    }
    return next;
  });
  const rows = durable(state.rows).flatMap((a) => {
    if (!inRange(a.goalId, occurrence(a)) || a.skipped) return [a];
    if (a.scheduledTime) sessions++;
    if (a.markedMissed && (all || mode === "missed")) missed++;
    if (all) return a.completed || a.markedMissed || a.scheduledTime ? [] : [a];
    if (clear && a.completed) {
      const next = reset(a);
      return keep(next) ? [next] : [];
    }
    if (mode === "missed" && a.markedMissed)
      return keep(reset(a)) ? [reset(a)] : [];
    if (unschedule && a.scheduledTime) {
      if (!a.completed && !a.markedMissed) return [];
      return [
        {
          ...a,
          scheduledTime: undefined,
          durationMins: undefined,
          completedAt: undefined,
        },
      ];
    }
    return [a];
  });
  return { goals, rows, completions, sessions, missed, exemptions, unschedule };
}

// A recovery entry contains only affected dates. Never roll back unrelated edits.
type Slice = {
  id: string;
  dates: string[];
  rows: Row[];
  done: string[];
  exceptions: string[];
};
function slice(state: HistoryState, id: string, dates: string[]): Slice {
  const g = state.goals.find((g) => g.id === id);
  if (!g) throw Error("Restore the goal first.");
  const set = new Set(dates);
  return {
    id,
    dates,
    rows: durable(state.rows).filter(
      (a) => a.goalId === id && set.has(occurrence(a)),
    ),
    done: records(g, state.rows)
      .filter((d) => set.has(d))
      .sort(),
    exceptions: (g.excludes?.individual ?? [])
      .filter((k) => k.startsWith("date:") && set.has(k.slice(5)))
      .sort(),
  };
}
function signature(s: Slice) {
  return JSON.stringify([
    s.done,
    s.exceptions,
    s.rows
      .map((a) => [
        a.id,
        a.date,
        occurrence(a),
        a.scheduledTime,
        a.durationMins,
        a.completed,
        a.completedAt,
        a.loggedDate,
        a.targetAmount,
        !!a.markedMissed,
        !!a.skipped,
        a.replacedAutoDate,
        a.location,
        a.sessionGroupId,
      ])
      .sort(),
  ]);
}
export type Undo = {
  time: number;
  label: string;
  parts: { before: Slice; expected: string }[];
};
export function backup(
  before: HistoryState,
  after: HistoryState,
  ids: string[],
  from: string,
  to: string,
  label: string,
): Undo {
  const parts = ids.flatMap((id) => {
    const dates = new Set<string>();
    for (const state of [before, after]) {
      const g = state.goals.find((g) => g.id === id)!;
      for (const a of durable(state.rows))
        if (a.goalId === id) dates.add(occurrence(a));
      for (const d of g.completedDates ?? []) dates.add(d);
      for (const k of g.excludes?.individual ?? [])
        if (k.startsWith("date:")) dates.add(k.slice(5));
    }
    const range = [...dates].filter((d) => d >= from && d <= to);
    const old = slice(before, id, range),
      expected = signature(slice(after, id, range));
    return signature(old) === expected ? [] : [{ before: old, expected }];
  });
  return { time: Date.now(), label, parts };
}
export function restore(state: HistoryState, undo: Undo): HistoryState {
  if (Date.now() - undo.time >= 30 * 86400000)
    throw Error("This backup has expired.");
  let goals = state.goals,
    rows = durable(state.rows);
  for (const { before: b, expected } of undo.parts) {
    const current = slice(state, b.id, b.dates);
    if (signature(current) !== expected)
      throw Error(
        "These records changed since this edit. No changes were made.",
      );
    rows = rows.filter(
      (a) => a.goalId !== b.id || !b.dates.includes(occurrence(a)),
    );
    if (
      b.rows.some((a) =>
        rows.some(
          (x) => x.id === a.id || (x.goalId === a.goalId && x.date === a.date),
        ),
      )
    )
      throw Error("A newer calendar entry conflicts with this recovery.");
    rows.push(...b.rows);
    goals = goals.map((g) =>
      g.id !== b.id
        ? g
        : exclusions(
            {
              ...g,
              completedDates: [
                ...(g.completedDates ?? []).filter((d) => !b.dates.includes(d)),
                ...b.done,
              ].sort(),
            },
            [
              ...(g.excludes?.individual ?? []).filter(
                (k) => !current.exceptions.includes(k),
              ),
              ...b.exceptions,
            ],
          ),
    );
  }
  return { goals, rows };
}
