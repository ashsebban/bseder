import test from "node:test";
import assert from "node:assert/strict";
import { parseAssignmentSnapshot } from "../src/features/planner/lib/assignment-payload";
import { apiAssignmentIdToDb } from "../src/features/planner/lib/assignment-api-ids";
import { getPersistableDayAssignments } from "../src/features/planner/lib/day-assignment-store";
const row = { id: "session-id", goalId: "goal-id", date: "2026-06-04", completed: false };
test("browser move skip grouping and location metadata survives validation", () => {
  const parsed = parseAssignmentSnapshot([{ ...row, skipped: true, replacedAutoDate: "2026-06-03", sessionGroupId: "group", location: "Shul", completedAfterWindow: true }]);
  assert.ok(parsed.success);
  assert.equal(parsed.data[0].status, "skipped");
  assert.equal(parsed.data[0].originalDate, "2026-06-03");
  assert.equal(parsed.data[0].sessionGroupId, "group");
  assert.equal(parsed.data[0].location, "Shul");
  assert.equal(parsed.data[0].completedAfterWindow, true);
});
test("invalid rows cannot silently turn a full snapshot into deletions", () => {
  for (const invalid of [null, {}, { ...row, date: "2026-02-30" }, { ...row, scheduledTime: "25:00" }, { ...row, targetAmount: -1 }, { ...row, status: "nonsense" }]) {
    assert.equal(parseAssignmentSnapshot([{ ...row, id: "valid" }, invalid]).success, false);
  }
  assert.equal(parseAssignmentSnapshot([row, row]).success, false);
});
test("untouched virtual rows are excluded but same-day sessions remain distinct", () => {
  const parsed = parseAssignmentSnapshot([{ ...row, id: "virtual:preview" }, { ...row, id: "generated:preview", generated: true }, row, { ...row, id: "session-two" }]);
  assert.ok(parsed.success);
  assert.deepEqual(parsed.data.map(a => a.id), [row.id, "session-two"]);
});
test("both browser clock completion times and ISO completion timestamps are accepted", () => {
  for (const completedAt of ["17:30", "2026-06-04T17:30:00.000Z"]) {
    const parsed = parseAssignmentSnapshot([{ ...row, completed: true, completedAt }]);
    assert.ok(parsed.success);
    assert.equal(parsed.data[0].completedAt, completedAt);
  }
});
test("acted-on recurring occurrences persist with independent stable per-user database ids", () => {
  const id = "generated:__pack_tefillin__:2026-06-04";
  const parsed = parseAssignmentSnapshot([{ ...row, id, generated: true, completed: true }]);
  assert.ok(parsed.success); assert.equal(parsed.data.length, 1);
  assert.notEqual(apiAssignmentIdToDb(id, "a"), apiAssignmentIdToDb(id, "b"));
  assert.equal(apiAssignmentIdToDb(id, "a"), apiAssignmentIdToDb(id, "a"));
  assert.ok(apiAssignmentIdToDb(id, "a").length <= 36);
  assert.equal(getPersistableDayAssignments([{ ...row, id, generated: true, completed: true }]).length, 1);
});
