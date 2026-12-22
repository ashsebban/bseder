import test from "node:test";
import assert from "node:assert/strict";
import type { Goal } from "../src/features/goals/types/goal";
import type { DayAssignment } from "../src/features/planner/lib/day-assignment-store";
import { goalWithAssignmentProgress, toggleGoalDateAssignments, toggleGoalPeriodAssignments, setNumericGoalProgress } from "../src/features/goals/lib/goal-progress-actions";
const now = new Date("2026-11-08T12:30:00");
const binary: Goal = { id: "g", title: "Goal", cadence: "daily", type: "binary", status: "ongoing" };
const make = (overrides: Partial<DayAssignment>): DayAssignment => ({ id: "a", goalId: "g", date: "2026-11-08", completed: true, ...overrides });

test("daily completion and undo write assignment records", () => {
  const done = toggleGoalDateAssignments(binary, [], "2026-11-08", now, () => "new");
  assert.equal(done[0].completed, true);
  assert.deepEqual(goalWithAssignmentProgress(binary, done, now).completedDates, ["2026-11-08"]);
  const undone = toggleGoalDateAssignments(binary, done, "2026-11-08", now);
  assert.equal(undone[0].completed, false);
});
test("period completion leaves historical rows unchanged", () => {
  const weekly = { ...binary, cadence: "weekly" as const };
  const historical = make({ date: "2026-10-01", periodKey: "2026-09-27" });
  const result = toggleGoalPeriodAssignments(weekly, [historical], now, () => "new");
  assert.equal(result[0], historical);
  assert.equal(result[1].periodKey, "2026-11-08");
  assert.equal(result[1].completed, true);
});
test("numeric increments and reductions preserve unrelated periods", () => {
  const goal = { ...binary, cadence: "weekly" as const, type: "quantified" as const, target: 10 };
  const old = make({ date: "2026-10-01", periodKey: "2026-09-27", targetAmount: 9 });
  const initial = setNumericGoalProgress(goal, [old], 3, now, () => "new");
  assert.equal(goalWithAssignmentProgress(goal, initial, now).current, 3);
  const reduced = setNumericGoalProgress(goal, initial, 1, now);
  assert.equal(goalWithAssignmentProgress(goal, reduced, now).current, 1);
  assert.equal(reduced[0], old);
});
test("numeric progress respects caps and rejects invalid numbers", () => {
  const goal = { ...binary, type: "quantified" as const, target: 5, noGettingAhead: true };
  assert.deepEqual(setNumericGoalProgress(goal, [], NaN, now), []);
  assert.deepEqual(setNumericGoalProgress(goal, [], -1, now), []);
  assert.deepEqual(setNumericGoalProgress(goal, [], 1.5, now), []);
  const capped = setNumericGoalProgress(goal, [], 8, now, () => "new");
  assert.equal(capped[0].targetAmount, 5);
});
test("reopening numeric completion retains a scheduled session", () => {
  const goal = { ...binary, type: "quantified" as const, target: 5 };
  const scheduled = make({ scheduledTime: "10:00", durationMins: 30, targetAmount: 5 });
  const result = setNumericGoalProgress(goal, [scheduled], 0, now);
  assert.equal(result[0].completed, false);
  assert.equal(result[0].scheduledTime, "10:00");
  assert.equal(result[0].durationMins, 30);
});
