import { test } from "node:test";
import { strict as assert } from "node:assert";
import { planTrackerSync } from "../src/lib/tracker-sync";
import type { Goal } from "../src/features/goals/types/goal";
import type { DayAssignment } from "../src/features/planner/lib/day-assignment-store";
const g: Goal = {
  id: "a",
  title: "Mincha",
  type: "binary",
  cadence: "daily",
  status: "ongoing",
  activeDays: ["Sun", "Mon"],
};
const remote = {
  ...g,
  userId: "u",
  updatedAt: "yesterday",
  createdAt: "past",
  activeDays: ["Mon", "Sun"],
};
const assignments = { base: null, local: [], server: [] };
test("audit fields, date ordering and row ordering do not block first sync", () => {
  const other = { ...g, id: "b" };
  const plan = planTrackerSync({
    goals: { base: null, local: [g, other], server: [other, remote] },
    assignments,
  });
  assert.equal(plan.conflicts, 0);
  assert.equal(plan.goals.length, 2);
});
test("on a first sync, goals only this device has (e.g. from onboarding) are kept without review", () => {
  const starter = { ...g, id: "starter" };
  const plan = planTrackerSync({
    goals: { base: null, local: [starter], server: [] },
    assignments,
  });
  assert.equal(plan.conflicts, 0);
  assert.deepEqual(plan.goals.map((goal) => goal.id), ["starter"]);
});
test("a changed timestamp does not conflict with an unrelated phone edit", () => {
  const plan = planTrackerSync({
    goals: {
      base: [remote],
      local: [{ ...g, title: "New title" }],
      server: [{ ...remote, updatedAt: "today" }],
    },
    assignments: { ...assignments, base: [] },
  });
  assert.equal(plan.conflicts, 0);
  assert.equal(plan.goals[0].title, "New title");
});
test("both devices renamed a goal: this device's name is used, and other changes and goals are kept", () => {
  const plan = planTrackerSync({
    goals: { base: [g], local: [{ ...g, title: "Mine" }], server: [{ ...remote, title: "Other", emoji: "x" }, { ...g, id: "b" }] },
    assignments: { ...assignments, base: [] },
  });
  assert.equal(plan.conflicts, 1);
  assert.deepEqual(plan.goals.map((x) => [x.title, x.emoji]), [["Mine", "x"], ["Mincha", undefined]]);
});
const entry = { id: "x", goalId: "a", date: "2026-12-05", completed: false };
const entries = (base: DayAssignment[] | null, local: DayAssignment[], server: DayAssignment[]) =>
  planTrackerSync({ goals: { base: base && [g], local: [g], server: [g] }, assignments: { base, local, server } });
test("something marked done on either device stays done, and a new time from the other is kept", () => {
  const done = { ...entry, completed: true, completedAt: "09:00" };
  assert.equal(entries([entry], [{ ...entry, skipped: true }], [done]).assignments[0].completed, true);
  assert.equal(entries([entry], [{ ...entry, skipped: true }], [done]).assignments[0].skipped, undefined);
  assert.equal(entries([entry], [done], [{ ...entry, markedMissed: true }]).assignments[0].completed, true);
  const both = entries([entry], [done], [{ ...entry, scheduledTime: "18:00" }]);
  assert.deepEqual([both.assignments[0].completed, both.assignments[0].scheduledTime], [true, "18:00"]);
  assert.deepEqual(both.goals[0].completedDates, [entry.date]);
  assert.equal(entries(null, [done], [entry]).assignments[0].completed, true, "a first sync too");
  assert.equal(entries([done], [entry], [done]).assignments[0].completed, false, "unticking on one device still works");
});
test("deleted on one device and changed on the other is kept", () => {
  const other = { ...entry, id: "z", date: "2026-12-06" };
  assert.equal(entries([entry, other], [other], [{ ...entry, scheduledTime: "18:00" }, other]).assignments.length, 2);
  assert.equal(entries([entry, other], [other], [entry, other]).assignments.length, 1, "a plain delete still deletes");
});
test("an empty cache never silently wipes a populated account", () => {
  const plan = planTrackerSync({
    goals: { base: [g], local: [], server: [g] },
    assignments: { ...assignments, base: [] },
  });
  assert.deepEqual(plan.goals.map((x) => x.id), ["a"]);
});
test("two copies of one slot use the existing server ID", () => {
  const plan = entries(null, [{ ...entry, completed: true }], [{ ...entry, id: "y" }]);
  assert.deepEqual(plan.assignments.map((a) => [a.id, a.completed]), [["y", true]]);
});
test("untidy records are tidied instead of stopping sync", () => {
  const twice = [entry, { ...entry, id: "y", scheduledTime: "20:00" }];
  assert.equal(entries(twice, twice, twice).assignments.length, 2, "one goal can be planned twice in a day");
  assert.deepEqual(entries([], [entry, { ...entry, id: "lost", goalId: "deleted" }], []).assignments.map((a) => a.id), ["x"], "an entry without its goal is dropped");
  const child = { ...g, id: "c", parentGoalId: "deleted" };
  assert.equal(planTrackerSync({ goals: { base: [child], local: [child], server: [child] }, assignments: { ...assignments, base: [] } }).goals[0].parentGoalId, undefined);
});
