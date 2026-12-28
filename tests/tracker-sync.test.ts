import { test } from "node:test";
import { strict as assert } from "node:assert";
import { planTrackerSync } from "../src/lib/tracker-sync";
import type { Goal } from "../src/features/goals/types/goal";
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
  assert.equal(plan.differences.length, 0);
  assert.equal(plan.goals.length, 2);
});
test("on a first sync, goals only this device has (e.g. from onboarding) are kept without review", () => {
  const starter = { ...g, id: "starter" };
  const plan = planTrackerSync({
    goals: { base: null, local: [starter], server: [] },
    assignments,
  });
  assert.equal(plan.differences.length, 0);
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
  assert.equal(plan.differences.length, 0);
  assert.equal(plan.goals[0].title, "New title");
});
test("real conflicts require review and choice preserves other rows", () => {
  const snapshot = {
    goals: {
      base: [g],
      local: [{ ...g, title: "Mine" }],
      server: [
        { ...remote, title: "Other" },
        { ...g, id: "b" },
      ],
    },
    assignments: { ...assignments, base: [] },
  };
  const plan = planTrackerSync(snapshot);
  assert.equal(plan.differences.length, 1);
  const resolved = planTrackerSync(snapshot, { "goal:a": "local" });
  assert.deepEqual(
    resolved.goals.map((g) => g.title),
    ["Mine", "Mincha"],
  );
});
test("assignment review also resolves the derived completion cache", () => {
  const a = { id: "x", goalId: "a", date: "2026-12-05", completed: true };
  const snapshot = {
    goals: {
      base: null,
      local: [{ ...g, completedDates: [a.date] }],
      server: [remote],
    },
    assignments: {
      base: null,
      local: [a],
      server: [{ ...a, completed: false }],
    },
  };
  assert.equal(planTrackerSync(snapshot).differences.length, 1);
  assert.deepEqual(
    planTrackerSync(snapshot, { "entry:x": "local" }).goals[0].completedDates,
    [a.date],
  );
  assert.deepEqual(
    planTrackerSync(snapshot, { "entry:x": "server" }).goals[0].completedDates,
    [],
  );
});
test("an empty cache never silently wipes a populated account", () => {
  const plan = planTrackerSync({
    goals: { base: [g], local: [], server: [g] },
    assignments: { ...assignments, base: [] },
  });
  assert.equal(plan.differences.length, 1);
  assert.equal(plan.goals.length, 1);
});
test("two copies of one slot use the existing server ID after review", () => {
  const a = { id: "x", goalId: "a", date: "2026-12-05", completed: true };
  const snapshot = {
    goals: { base: null, local: [g], server: [g] },
    assignments: {
      base: null,
      local: [a],
      server: [{ ...a, id: "y", completed: false }],
    },
  };
  const result = planTrackerSync(snapshot, { "entry:y": "local" });
  assert.equal(result.invalid, false);
  assert.deepEqual(result.assignments, [{ ...a, id: "y" }]);
});
test("a half-done twice-a-day goal has two rows on one day, and still syncs", () => {
  const rows = [
    { id: "x", goalId: "a", date: "2026-12-28", completed: true, targetAmount: 1 },
    { id: "y", goalId: "a", date: "2026-12-28", completed: false, targetAmount: 1 },
  ];
  const plan = (goal: Goal) => planTrackerSync({ goals: { base: [goal], local: [goal], server: [goal] }, assignments: { base: rows, local: rows, server: rows } });
  const twice = plan({ ...g, type: "quantified", target: 2 });
  assert.equal(twice.invalid, false);
  assert.deepEqual(twice.assignments, rows);
  assert.equal(plan(g).invalid, true, "a yes-or-no goal still has one row a day");
});
