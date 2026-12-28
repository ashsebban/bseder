import type { Goal } from "../../goals/types/goal";
import { isGoalApplicableOnDate } from "../../goals/lib/goal-applicability";
import {
  createDayAssignmentId,
  type DayAssignment,
} from "../../planner/lib/day-assignment-store";
import {
  getSessionGroupAssignments,
  parseSessionGroupActionId,
} from "../../planner/lib/day-assignment-groups";

export function resolveAssignmentsForAction(
  assignments: DayAssignment[],
  actionId: string,
): DayAssignment[] {
  const sessionGroupId = parseSessionGroupActionId(actionId);
  if (sessionGroupId) return getSessionGroupAssignments(assignments, sessionGroupId);
  return assignments.filter((assignment) => assignment.id === actionId);
}

/**
 * The days to mark as skipped when these rows are taken off the planner. Without the mark, a repeating goal
 * fills its day in again, even one that had been given a time.
 */
export function daysToSkip(goal: Goal | undefined, rows: DayAssignment[]): string[] {
  const days = new Set<string>();
  for (const a of rows) {
    if (a.replacedAutoDate) days.add(a.replacedAutoDate);
    if (a.generated || (goal && isGoalApplicableOnDate(goal, a.date, { mode: "auto" }))) days.add(a.date);
  }
  return [...days];
}

export function sumAssignmentAmounts(assignments: DayAssignment[], fallbackAmount: number): number {
  return assignments.reduce((sum, assignment) => sum + (assignment.targetAmount ?? fallbackAmount), 0);
}

export function suggestedAssignmentAmount(goal: Goal): number {
  if (goal.cadence === "daily") return goal.target ?? 1;
  return Math.ceil((goal.target ?? 1) / Math.max(1, goal.activeDays?.length ?? 7));
}

export function applyQuantifiedAssignmentCompletion({
  assignments,
  assignmentId,
  goal,
  amount,
  completedAt,
  createId = createDayAssignmentId,
}: {
  assignments: DayAssignment[];
  assignmentId: string;
  goal: Goal;
  amount: number;
  completedAt: string | undefined;
  createId?: () => string;
}): DayAssignment[] {
  const original = assignments.find((assignment) => assignment.id === assignmentId);
  if (!original) return assignments;

  const plannedAmount = original.targetAmount ?? suggestedAssignmentAmount(goal);
  if (amount >= plannedAmount) {
    return assignments.map((assignment) => {
      if (assignment.id !== assignmentId) return assignment;
      return {
        ...assignment,
        targetAmount: plannedAmount,
        completed: true,
        completedAt,
      };
    });
  }

  const sessionGroupId = original.sessionGroupId ?? createId();
  const remainingAmount = plannedAmount - amount;
  const completedFragment: DayAssignment = {
    ...original,
    targetAmount: amount,
    completed: true,
    completedAt,
    replacedAutoDate: undefined,
    sessionGroupId,
  };
  const remainingFragment: DayAssignment = {
    id: createId(),
    goalId: original.goalId,
    date: original.date,
    occurrenceDate: original.occurrenceDate,
    completed: false,
    targetAmount: remainingAmount,
    periodKey: original.periodKey,
    replacedAutoDate: original.replacedAutoDate,
    sessionGroupId,
    generated: original.generated,
  };

  return assignments.flatMap((assignment) =>
    assignment.id === assignmentId
      ? [completedFragment, remainingFragment]
      : [assignment],
  );
}

export function reopenCollapsedSessionGroupAsSingleAssignment(
  assignments: DayAssignment[],
  actionId: string,
): DayAssignment[] {
  const sessionGroupId = parseSessionGroupActionId(actionId);
  if (!sessionGroupId) return assignments;

  const groupAssignments = getSessionGroupAssignments(assignments, sessionGroupId);
  if (groupAssignments.length <= 1 || !groupAssignments.every((assignment) => assignment.completed)) {
    return assignments;
  }

  const representative = groupAssignments.find((assignment) => assignment.replacedAutoDate) ?? groupAssignments[0];
  const scheduledOwner = groupAssignments.find(
    (assignment) => assignment.scheduledTime !== undefined || assignment.durationMins !== undefined,
  );
  const groupAssignmentIds = new Set(groupAssignments.map((assignment) => assignment.id));
  const recombinedAssignment: DayAssignment = {
    ...representative,
    completed: false,
    completedAt: undefined,
    loggedDate: undefined,
    completedAfterWindow: undefined,
    scheduledTime: scheduledOwner?.scheduledTime ?? representative.scheduledTime,
    durationMins: scheduledOwner?.loggedDate ? undefined : scheduledOwner?.durationMins ?? representative.durationMins,
    targetAmount: groupAssignments.reduce(
      (sum, assignment) => sum + (assignment.targetAmount ?? 1),
      0,
    ),
  };

  return assignments.flatMap((assignment) => {
    if (assignment.id !== representative.id) {
      return groupAssignmentIds.has(assignment.id) ? [] : [assignment];
    }
    return [recombinedAssignment];
  });
}
