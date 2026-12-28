import { test } from "node:test";
import assert from "node:assert/strict";
import { dayAmount, setDayAmount } from "../src/features/goals/lib/day-amount";
import type { Goal } from "../src/features/goals/types/goal";
import type { DayAssignment } from "../src/features/planner/lib/day-assignment-store";

const day = "2026-12-28";
const goal: Goal = { id: "g", title: "Learn Torah", cadence: "daily", type: "quantified", status: "ongoing", target: 2, targetUnit: "Times" };
const other: DayAssignment = { id: "o", goalId: "x", date: day, completed: true };
const set = (rows: DayAssignment[], amount: number, g = goal) => setDayAmount(g, rows, day, day, amount, "09:00");
const shape = (rows: DayAssignment[]) => rows.filter(a => a.goalId === "g").map(a => [a.targetAmount, a.completed, a.scheduledTime]);

test("twice a day counts 0, 1, 2 and back, without touching other goals or adding to the plan", () => {
  let rows: DayAssignment[] = [other, { id: "generated:g:" + day, goalId: "g", date: day, completed: false, targetAmount: 2, generated: true }];
  rows = set(rows, 1).rows;
  assert.equal(dayAmount(goal, rows, day), 1);
  assert.deepEqual(shape(rows), [[1, true, undefined], [1, false, undefined]]);
  assert.ok(rows.every(a => !a.generated && !a.id.startsWith("generated:")), "the rows can be saved");
  rows = set(rows, 2).rows;
  assert.equal(dayAmount(goal, rows, day), 2);
  rows = set(rows, 1).rows;
  assert.equal(dayAmount(goal, rows, day), 1);
  rows = set(rows.map(a => a.goalId === "g" ? { ...a, sessionGroupId: undefined } : a), 0).rows; // as after a reload
  assert.deepEqual(shape(rows), [[2, false, undefined]]);
  assert.deepEqual(rows[0], other);
});

test("sessions at different times stay separate", () => {
  const rows: DayAssignment[] = ["08:00", "20:00"].map((scheduledTime, i) => ({ id: "s" + i, goalId: "g", date: day, completed: false, targetAmount: 1, scheduledTime }));
  const one = set(rows, 1).rows;
  assert.deepEqual(shape(one), [[1, true, "08:00"], [1, false, "20:00"]]);
  assert.deepEqual(shape(set(set(one, 2).rows, 1).rows), [[1, true, "08:00"], [1, false, "20:00"]]);
});

test("works before the day has a row, for part of a big amount, and for a day marked done the old way", () => {
  assert.deepEqual(shape(set([], 1).rows), [[1, true, undefined], [1, false, undefined]]);
  const pages = { ...goal, target: 10 };
  const seven = set([], 7, pages).rows;
  assert.equal(dayAmount(pages, seven, day), 7);
  assert.equal(dayAmount(pages, set(seven, 4, pages).rows, day), 4);
  const old = { ...goal, completedDates: [day] };
  assert.equal(dayAmount(old, [], day), 2);
  const back = set([], 1, old);
  assert.equal(dayAmount(back.goal, back.rows, day), 1);
});
