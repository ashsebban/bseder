import test from "node:test";
import assert from "node:assert/strict";

import { planAssignmentRows, type StoredAssignmentRow } from "../src/features/goals/lib/assignment-row-plan";

let n = 0;
const newId = () => `new-${++n}`;
const row = (id: string, clientId: string | null, goalId: string, date: string): StoredAssignmentRow => ({ id, clientId, goalId, date });

test("known client ids keep their row", () => {
  const plan = planAssignmentRows([{ id: "c1", goalId: "g", date: "2026-12-17" }], [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c1"), "r1");
  assert.equal(plan.reused.size, 0);
});

test("a new id for a day that already has a row (e.g. a deleted one) takes that row over", () => {
  const plan = planAssignmentRows([{ id: "c2", goalId: "g", date: "2026-12-17" }], [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c2"), "r1");
  assert.deepEqual([...plan.reused], ["r1"]);
});

test("a new id for an empty day gets a new row", () => {
  const plan = planAssignmentRows([{ id: "c2", goalId: "g", date: "2026-12-18" }], [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.match(plan.rowIds.get("c2")!, /^new-/);
});

test("the same day on another goal is not taken over", () => {
  const plan = planAssignmentRows([{ id: "c2", goalId: "other", date: "2026-12-17" }], [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.notEqual(plan.rowIds.get("c2"), "r1");
});

test("a second session of a goal on the same day gets its own row", () => {
  const plan = planAssignmentRows(
    [{ id: "c1", goalId: "g", date: "2026-12-17" }, { id: "c2", goalId: "g", date: "2026-12-17" }],
    [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c1"), "r1");
  assert.match(plan.rowIds.get("c2")!, /^new-/);
});

test("two new sessions on one day share out the free rows, then get new ones", () => {
  const plan = planAssignmentRows(
    [{ id: "c2", goalId: "g", date: "2026-12-17" }, { id: "c3", goalId: "g", date: "2026-12-17" }],
    [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c2"), "r1");
  assert.match(plan.rowIds.get("c3")!, /^new-/);
});

test("a new id can use a day that its old row is moving away from", () => {
  const plan = planAssignmentRows(
    [{ id: "c1", goalId: "g", date: "2026-12-18" }, { id: "c2", goalId: "g", date: "2026-12-17" }],
    [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c1"), "r1");
  assert.match(plan.rowIds.get("c2")!, /^new-/);
});

test("two rows swapping days keep their rows", () => {
  const plan = planAssignmentRows(
    [{ id: "c1", goalId: "g", date: "2026-12-18" }, { id: "c2", goalId: "g", date: "2026-12-17" }],
    [row("r1", "c1", "g", "2026-12-17"), row("r2", "c2", "g", "2026-12-18")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("c1"), "r1");
  assert.equal(plan.rowIds.get("c2"), "r2");
});

test("a goal mismatch on a known id is a conflict", () => {
  const plan = planAssignmentRows([{ id: "c1", goalId: "other", date: "2026-12-17" }], [row("r1", "c1", "g", "2026-12-17")], newId);
  assert.deepEqual(plan, { ok: false, reason: "Assignment goal conflict" });
});

test("rows without a client id are matched by their database id", () => {
  const plan = planAssignmentRows([{ id: "r1", goalId: "g", date: "2026-12-17" }], [row("r1", null, "g", "2026-12-17")], newId);
  assert.ok(plan.ok);
  assert.equal(plan.rowIds.get("r1"), "r1");
});
