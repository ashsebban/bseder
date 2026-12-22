import type { Goal } from "../../goals/types/goal";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";
import { loadGoals, saveGoals } from "../../goals/lib/goal-store";
import { loadDayAssignments, saveDayAssignments } from "../../planner/lib/day-assignment-store";
import { findPrayerGoal } from "./prayer-completion";
import type { Prayer } from "../types/minyan";
import { getPrayerLabel } from "./prayer-detector";
import { toIsoDate } from "../../../lib/date";
import { fetchApi } from "../../../lib/api-client";

function generateId(): string { return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }

export interface AddMinyanParams {
  storageScope: string;
  prayer: Prayer;
  shulName: string;
  address: string;
  time: string;
  durationMins?: number;
  date?: string;
}

export type AddMinyanResult = {
  kind: "created" | "replaced" | "adhoc";
  goalTitle: string;
  prayer: Prayer;
  time: string;
  shulName: string;
};

export function planMinyanToCalendar(
  { prayer, shulName, address, time, durationMins = 30, date }: Omit<AddMinyanParams, "storageScope">,
  goals: Goal[],
  assignments: DayAssignment[],
): { goals: Goal[]; assignments: DayAssignment[]; result: AddMinyanResult } {
  const isoDate = date ?? toIsoDate(new Date());
  const location = [shulName, address].filter(Boolean).join(" · ");
  const candidate = findPrayerGoal(goals, prayer);
  const existingGoal = candidate?.cadence === "one-time" && candidate.dueDate && candidate.dueDate !== isoDate ? null : candidate;
  const goal: Goal = existingGoal ?? {
    id: generateId(), title: `${getPrayerLabel(prayer)} · ${shulName}`,
    cadence: "one-time", type: "binary", status: "ongoing", adhoc: true, dueDate: isoDate,
  };
  // Completed history is immutable when choosing a new minyan.
  const existing = assignments.find(a => a.goalId === goal.id && a.date === isoDate && !a.skipped && !a.completed);
  const nextAssignments = existing
    ? assignments.map(a => a.id === existing.id ? { ...a, scheduledTime: time, durationMins, location } : a)
    : [...assignments, { id: generateId(), goalId: goal.id, date: isoDate, completed: false, scheduledTime: time, durationMins, location }];
  return {
    goals: existingGoal ? goals : [...goals, goal],
    assignments: nextAssignments,
    result: { kind: existing ? "replaced" : existingGoal ? "created" : "adhoc", goalTitle: goal.title, prayer, time, shulName },
  };
}

export function addMinyanToCalendar(params: AddMinyanParams): AddMinyanResult {
  const update = planMinyanToCalendar(params, loadGoals(params.storageScope), loadDayAssignments(params.storageScope));
  saveGoals(params.storageScope, update.goals);
  saveDayAssignments(params.storageScope, update.assignments);
  return update.result;
}

export async function persistMinyanToCalendar(params: AddMinyanParams): Promise<AddMinyanResult> {
  // A fresh device must reuse server prayer goals, and success must mean both
  // the goal and assignment committed, not merely a localStorage mutation.
  const [{ goals }, { assignments }] = await Promise.all([
    fetchApi<{ goals: Goal[] }>("/api/goals"),
    fetchApi<{ assignments: DayAssignment[] }>("/api/assignments"),
  ]);
  const update = planMinyanToCalendar(params, goals, assignments);
  await fetchApi("/api/planner-sync", {
    method: "POST",
    body: JSON.stringify({ goals: update.goals, assignments: update.assignments, expectedUserId: params.storageScope }),
  });
  saveGoals(params.storageScope, update.goals);
  saveDayAssignments(params.storageScope, update.assignments);
  return update.result;
}
