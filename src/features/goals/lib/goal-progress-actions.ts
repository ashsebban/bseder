import type { Goal } from "../types/goal";
import { toIsoDate } from "../../../lib/date";
import { createDayAssignmentId, type DayAssignment } from "../../planner/lib/day-assignment-store";
import { computePeriodKey } from "../../planner/lib/period-key";
import { getAssignmentOccurrenceDate, getGoalOccurrenceDateForPlannerDate } from "../../calendar/lib/goal-day";

function todayOccurrence(goal: Goal, now: Date) {
  return getGoalOccurrenceDateForPlannerDate(goal, toIsoDate(now), { now });
}
function inPeriod(goal: Goal, assignment: DayAssignment, now: Date): boolean {
  if (assignment.goalId !== goal.id || assignment.skipped) return false;
  const date = getAssignmentOccurrenceDate(assignment);
  if (goal.cadence === "daily") return date === todayOccurrence(goal, now);
  const key = computePeriodKey(goal.cadence, now);
  if (key) return (assignment.periodKey ?? computePeriodKey(goal.cadence, new Date(`${date}T12:00:00`))) === key;
  return (!goal.startDate || date >= goal.startDate) && (!goal.endDate || date <= goal.endDate);
}
function amount(goal: Goal, assignment: DayAssignment) { return assignment.targetAmount ?? (goal.cadence === "daily" ? goal.target : undefined) ?? 1; }
function clock(now: Date) { return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; }

export function goalWithAssignmentProgress(goal: Goal, assignments: DayAssignment[], now: Date): Goal {
  const completed = assignments.filter((a) => a.goalId === goal.id && a.completed && !a.skipped);
  return { ...goal,
    completedDates: [...new Set(completed.map(getAssignmentOccurrenceDate))].sort(),
    current: goal.type === "quantified" ? completed.filter((a) => inPeriod(goal, a, now)).reduce((sum, a) => sum + amount(goal, a), 0) : goal.current,
  };
}
function toggleMatching(goal: Goal, assignments: DayAssignment[], matches: (a: DayAssignment) => boolean, occurrenceDate: string, now: Date, createId: () => string, onlyOne = false): DayAssignment[] {
  const matching = assignments.filter((a) => a.goalId === goal.id && !a.skipped && matches(a));
  const complete = !matching.some((a) => a.completed);
  if (matching.length) {
    const selected = complete && onlyOne ? [matching.find((a) => getAssignmentOccurrenceDate(a) === occurrenceDate) ?? matching[0]] : matching;
    const ids = new Set(selected.map((a) => a.id));
    return assignments.map((a) => ids.has(a.id) ? { ...a, completed: complete, completedAt: complete ? clock(now) : undefined, completedAfterWindow: complete ? a.completedAfterWindow : undefined } : a);
  }
  return [...assignments, {
    id: createId(), goalId: goal.id, date: occurrenceDate === todayOccurrence(goal, now) ? toIsoDate(now) : occurrenceDate,
    occurrenceDate, periodKey: computePeriodKey(goal.cadence, now), completed: true, completedAt: clock(now),
  }];
}
export function toggleGoalDateAssignments(goal: Goal, assignments: DayAssignment[], occurrenceDate: string, now: Date, createId = createDayAssignmentId): DayAssignment[] {
  return toggleMatching(goal, assignments, (a) => getAssignmentOccurrenceDate(a) === occurrenceDate, occurrenceDate, now, createId);
}
export function toggleGoalPeriodAssignments(goal: Goal, assignments: DayAssignment[], now: Date, createId = createDayAssignmentId): DayAssignment[] {
  return toggleMatching(goal, assignments, (a) => inPeriod(goal, a, now), todayOccurrence(goal, now), now, createId, true);
}
export function setNumericGoalProgress(goal: Goal, assignments: DayAssignment[], desired: number, now: Date, createId = createDayAssignmentId): DayAssignment[] {
  if (!Number.isSafeInteger(desired) || desired < 0) return assignments;
  const capped = goal.noGettingAhead && goal.target !== undefined ? Math.min(desired, goal.target + (goal.backlog ?? 0)) : desired;
  const current = assignments.filter((a) => a.completed && inPeriod(goal, a, now)).reduce((sum, a) => sum + amount(goal, a), 0);
  const difference = capped - current;
  if (difference === 0) return assignments;
  if (difference > 0) return [...assignments, {
    id: createId(), goalId: goal.id, date: toIsoDate(now), occurrenceDate: todayOccurrence(goal, now),
    periodKey: computePeriodKey(goal.cadence, now), targetAmount: difference, completed: true, completedAt: clock(now),
  }];
  let remaining = -difference;
  const next = [...assignments];
  for (let index = next.length - 1; index >= 0 && remaining > 0; index--) {
    const a = next[index];
    if (!a.completed || !inPeriod(goal, a, now)) continue;
    const oldAmount = amount(goal, a);
    const keep = Math.max(0, oldAmount - remaining);
    remaining -= oldAmount - keep;
    next[index] = keep > 0 ? { ...a, targetAmount: keep } : { ...a, completed: false, completedAt: undefined, completedAfterWindow: undefined };
  }
  return next;
}
