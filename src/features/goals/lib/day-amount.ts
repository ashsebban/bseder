import type { Goal } from "../types/goal";
import { createDayAssignmentId, toDurableAssignment, type DayAssignment } from "../../planner/lib/day-assignment-store";
import { computePeriodKey } from "../../planner/lib/period-key";
import { getAssignmentOccurrenceDate } from "../../calendar/lib/goal-day";
import { applyQuantifiedAssignmentCompletion, suggestedAssignmentAmount } from "../../calendar/lib/assignment-actions";

type State = { goal: Goal; rows: DayAssignment[] };

/** How much of a "2 times a day" kind of goal is done on a day. */
export function dayAmount(goal: Goal, rows: DayAssignment[], date: string): number {
  const mine = rows.filter(a => a.goalId === goal.id && !a.skipped && a.completed && getAssignmentOccurrenceDate(a) === date);
  if (!mine.length && goal.completedDates?.includes(date)) return goal.target ?? 1;
  return mine.reduce((sum, a) => sum + (a.targetAmount ?? 1), 0);
}

/**
 * Set how much is done on a day, using the same rows as the calendar. Sessions planned at different times stay
 * separate: adding ticks the next open one, and taking away reopens the last one ticked.
 */
export function setDayAmount(goal: Goal, rows: DayAssignment[], date: string, plannerDate: string, amount: number, time: string): State {
  const isMine = (a: DayAssignment) => a.goalId === goal.id && !a.skipped && getAssignmentOccurrenceDate(a) === date;
  const before = dayAmount(goal, rows, date);
  let next = rows.map(a => (isMine(a) ? toDurableAssignment(a) : a));
  if (!next.some(isMine)) {
    next = [...next, { id: createDayAssignmentId(), goalId: goal.id, date: plannerDate, occurrenceDate: date === plannerDate ? undefined : date,
      periodKey: computePeriodKey(goal.cadence, new Date(date + "T00:00:00")), targetAmount: goal.target ?? 1, completed: false }];
  }
  let done = 0;
  for (const a of next) if (isMine(a) && a.completed) done += a.targetAmount ?? 1;

  for (const a of next.filter(isMine).reverse()) {
    if (done <= amount) break;
    if (!a.completed) continue;
    done -= a.targetAmount ?? 1;
    next = next.map(b => b.id !== a.id ? b : { ...b, completed: false, completedAt: undefined, completedAfterWindow: undefined, loggedDate: undefined, durationMins: b.loggedDate ? undefined : b.durationMins });
  }
  next = joinOpenParts(next, isMine);

  for (const a of next.filter(isMine)) {
    if (done >= amount) break;
    if (a.completed) continue;
    const part = Math.min(amount - done, a.targetAmount ?? suggestedAssignmentAmount(goal));
    next = applyQuantifiedAssignmentCompletion({ assignments: next, assignmentId: a.id, goal, amount: part, completedAt: a.scheduledTime ?? time });
    done += part;
  }
  const completedDates = amount < before ? goal.completedDates?.filter(d => d !== date) : goal.completedDates;
  return { goal: { ...goal, completedDates }, rows: next };
}

/** Ticking part of a row splits it in two. Once both parts are open again, make them one row again. */
function joinOpenParts(rows: DayAssignment[], isMine: (a: DayAssignment) => boolean): DayAssignment[] {
  const open: DayAssignment[] = [];
  const joined = rows.flatMap(a => {
    if (!isMine(a) || a.completed) return [a];
    // The server doesn't keep sessionGroupId, so parts without a time are joined by having no time.
    const kept = open.find(b => !(a.scheduledTime && b.scheduledTime) &&
      ((!a.scheduledTime && !b.scheduledTime) || (!!a.sessionGroupId && a.sessionGroupId === b.sessionGroupId)));
    if (!kept) { const copy = { ...a }; open.push(copy); return [copy]; }
    kept.targetAmount = (kept.targetAmount ?? 1) + (a.targetAmount ?? 1);
    kept.scheduledTime ??= a.scheduledTime;
    kept.durationMins ??= a.durationMins;
    kept.replacedAutoDate ??= a.replacedAutoDate;
    return [];
  });
  return joined.map(a => a.sessionGroupId && isMine(a) && !joined.some(b => b.id !== a.id && b.sessionGroupId === a.sessionGroupId) ? { ...a, sessionGroupId: undefined } : a);
}
