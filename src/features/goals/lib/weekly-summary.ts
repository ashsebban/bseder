import { addDays, formatWeekRangeLabel, startOfWeek, toIsoDate } from "../../../lib/date";
import { getGoalTimeStateForNow } from "../../calendar/lib/goal-time-window";
import { getAssignmentOccurrenceDate, getGoalOccurrenceDateForPlannerDate, getGoalOccurrenceKey } from "../../calendar/lib/goal-day";
import type { DayZmanim } from "../../calendar/lib/zmanim";
import { isGoalApplicableOnDate } from "./goal-applicability";
import type { Goal } from "../types/goal";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";
import { buildAssignmentDisplayGroups } from "../../planner/lib/day-assignment-groups";

interface WeeklyGoalOccurrence {
  goalId: string;
  date: string;
  completed: boolean;
  futureCompletion?: boolean;
}

export interface WeeklyGoalsSummary {
  weekStart: Date;
  weekEnd: Date;
  label: string;
  total: number;
  completed: number;
  missed: number;
  remaining: number;
  dueToday: number;
  completionRate: number;
  futureCompletionDates: string[];
  days: { date: string; total: number; completed: number; missed: number }[];
}

function occurrenceKey(goalId: string, isoDate: string): string {
  return getGoalOccurrenceKey(goalId, isoDate);
}

function isGoalCountable(goal: Goal): boolean {
  return goal.status === "ongoing" && !goal.adhoc;
}

export function buildWeeklyGoalsSummary({
  goals,
  assignments,
  today,
  weekOf = today,
  now = today,
  todayZmanim = null,
  weekStartsOn,
  excludedByGoal,
}: {
  goals: Goal[];
  assignments: DayAssignment[];
  today: Date;
  weekOf?: Date;
  now?: Date;
  todayZmanim?: DayZmanim | null;
  weekStartsOn: 0 | 1;
  excludedByGoal?: Map<string, Set<string>>;
}): WeeklyGoalsSummary {
  const weekStart = startOfWeek(weekOf, weekStartsOn);
  const weekEndExclusive = addDays(weekStart, 7);
  const weekEnd = addDays(weekEndExclusive, -1);
  const weekStartIso = toIsoDate(weekStart);
  const weekEndIso = toIsoDate(weekEndExclusive);
  const todayIso = toIsoDate(today);
  const goalsById = new Map(goals.filter(isGoalCountable).map((goal) => [goal.id, goal]));

  const weekAssignments = assignments.filter((assignment) => (
    getAssignmentOccurrenceDate(assignment) >= weekStartIso &&
    getAssignmentOccurrenceDate(assignment) < weekEndIso &&
    assignment.skipped !== true &&
    goalsById.has(assignment.goalId)
  ));

  const occurrences: WeeklyGoalOccurrence[] = [];
  const existingOccurrenceKeys = new Set<string>();
  const skippedOccurrenceKeys = new Set(
    assignments
      .filter((assignment) => assignment.skipped === true)
      .map((assignment) => occurrenceKey(assignment.goalId, getAssignmentOccurrenceDate(assignment))),
  );
  const replacedOccurrenceKeys = new Set(
    assignments
      .filter((assignment) => assignment.replacedAutoDate !== undefined)
      .map((assignment) => occurrenceKey(assignment.goalId, assignment.replacedAutoDate!)),
  );

  for (let cursor = new Date(weekStart); cursor < weekEndExclusive; cursor = addDays(cursor, 1)) {
    const plannerDateIso = toIsoDate(cursor);
    const assignmentsForDay = weekAssignments.filter((assignment) => assignment.date === plannerDateIso);

    for (const group of buildAssignmentDisplayGroups(assignmentsForDay)) {
      const goal = goalsById.get(group.representative.goalId);
      if (!goal) continue;
      const occurrenceDate = getAssignmentOccurrenceDate(group.representative);
      if ((goal.startDate && occurrenceDate<goal.startDate)||goal.excludes?.individual?.includes("date:"+occurrenceDate)) continue;
      const key = occurrenceKey(goal.id, occurrenceDate);
      existingOccurrenceKeys.add(key);
      const recorded=group.assignments.every(assignment=>assignment.completed);
      // A scheduled future civil date is not an actual completion yet. A Jewish-day
      // occurrence can legitimately have tomorrow's label on today's planner date.
      const future=recorded&&group.assignments.some(assignment=>assignment.date>todayIso);
      occurrences.push({goalId:goal.id,date:occurrenceDate,completed:recorded&&!future,futureCompletion:future});
    }

    for (const goal of goalsById.values()) {
      const occurrenceDate = getGoalOccurrenceDateForPlannerDate(goal, cursor, {
        zmanim: toIsoDate(cursor) === todayIso ? todayZmanim : null,
      });
      const key = occurrenceKey(goal.id, occurrenceDate);
      if (
        existingOccurrenceKeys.has(key) ||
        skippedOccurrenceKeys.has(key) ||
        replacedOccurrenceKeys.has(key)
      ) {
        continue;
      }
      if (!isGoalApplicableOnDate(goal, occurrenceDate, { excludedByGoal, mode: "auto" })) continue;
      occurrences.push({
        goalId: goal.id,
        date: occurrenceDate,
        completed: occurrenceDate<=todayIso&&(goal.completedDates?.includes(occurrenceDate)??false),
        futureCompletion: occurrenceDate>todayIso&&(goal.completedDates?.includes(occurrenceDate)??false),
      });
      existingOccurrenceKeys.add(key);
    }
  }

  function isMissedOccurrence(occurrence: WeeklyGoalOccurrence): boolean {
    if (occurrence.completed) return false;
    if (occurrence.date < todayIso) return true;
    if (occurrence.date > todayIso) return false;

    const goal = goalsById.get(occurrence.goalId);
    if (!goal) return false;
    return getGoalTimeStateForNow(goal, todayZmanim ?? undefined, true, now) === "expired";
  }

  const completed = occurrences.filter((occurrence) => occurrence.completed).length;
  const missed = occurrences.filter(isMissedOccurrence).length;
  const remaining = occurrences.filter((occurrence) => !occurrence.completed && !isMissedOccurrence(occurrence)).length;
  const dueToday = occurrences.filter((occurrence) => (
    !occurrence.completed &&
    occurrence.date === todayIso &&
    !isMissedOccurrence(occurrence)
  )).length;
  const total = occurrences.length;

  return {
    weekStart,
    weekEnd,
    label: formatWeekRangeLabel(weekStart, weekEnd),
    total,
    completed,
    missed,
    remaining,
    dueToday,
    completionRate: total > 0 ? completed / total : 0,
    futureCompletionDates: [...new Set(occurrences.filter(o=>o.futureCompletion).map(o=>o.date))].sort(),
    days: Array.from({length:7},(_,i)=>{const date=toIsoDate(addDays(weekStart,i));const day=occurrences.filter(o=>o.date===date);return {date,total:day.length,completed:day.filter(o=>o.completed).length,missed:day.filter(isMissedOccurrence).length};}),
  };
}
