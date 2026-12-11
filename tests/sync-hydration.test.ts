import test from "node:test";
import assert from "node:assert/strict";
import { isCompleteSyncSnapshot } from "../src/lib/sync-hydration";

const goals = { status: "fulfilled", value: { goals: [] } } as const;
const assignments = { status: "fulfilled", value: { assignments: [] } } as const;
const failed = { status: "rejected", reason: new Error("network unavailable") } as const;

test("permits snapshot writes only after both server reads succeed", () => {
  assert.equal(isCompleteSyncSnapshot(goals, assignments), true);
  assert.equal(isCompleteSyncSnapshot(failed, assignments), false);
  assert.equal(isCompleteSyncSnapshot(goals, failed), false);
  assert.equal(isCompleteSyncSnapshot(failed, failed), false);
});

test("rejects malformed responses even if HTTP requests succeed", () => {
  assert.equal(isCompleteSyncSnapshot({ status: "fulfilled", value: { goals: null } }, assignments), false);
  assert.equal(isCompleteSyncSnapshot(goals, { status: "fulfilled", value: { assignments: {} } }), false);
});
