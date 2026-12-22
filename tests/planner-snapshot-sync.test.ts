import test from "node:test";
import assert from "node:assert/strict";
import { createPlannerSnapshotWriter, type PlannerSnapshot } from "../src/lib/planner-snapshot-sync";

const snapshot = (title: string): PlannerSnapshot => ({ goals: [{ id: "g", title, cadence: "daily", type: "binary", status: "ongoing" }], assignments: [] });

test("snapshot writes serialize and coalesce pending updates", async () => {
  const sent: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const writer = createPlannerSnapshotWriter(async (payload) => { sent.push(payload.goals[0].title); if (sent.length === 1) await gate; });
  const first = writer.enqueue("u", snapshot("A"));
  await Promise.resolve();
  const second = writer.enqueue("u", snapshot("B"));
  const third = writer.enqueue("u", snapshot("C"));
  assert.deepEqual(sent, ["A"]);
  release();
  await Promise.all([first, second, third]);
  assert.deepEqual(sent, ["A", "C"]);
  await writer.enqueue("u", snapshot("D"));
  assert.deepEqual(sent, ["A", "C", "D"], "a subsequent save cannot get stuck after resolving prior waiters");
});

test("acknowledged snapshots skip no-op writes and omit orphan assignments", async () => {
  const sent: PlannerSnapshot[] = [];
  const writer = createPlannerSnapshotWriter(async (payload) => { sent.push(payload); });
  writer.recordServerSnapshot("u", snapshot("A"));
  await writer.enqueue("u", snapshot("A"));
  assert.equal(sent.length, 0);
  await writer.enqueue("u", { goals: [], assignments: [{ id: "a", goalId: "g", date: "2026-11-08", completed: true }] });
  assert.deepEqual(sent, [{ goals: [], assignments: [] }]);
});

test("failed snapshots retry before the next page hydrates", async () => {
  let calls = 0;
  const writer = createPlannerSnapshotWriter(async () => { if (++calls === 1) throw Error("offline"); });
  await assert.rejects(writer.enqueue("u", snapshot("A")), /offline/);
  await writer.waitForWrites("u");
  assert.equal(calls, 2);
});

test("reverting a failed edit to the acknowledged baseline cancels retry", async () => {
  const sent: string[] = [];
  const writer = createPlannerSnapshotWriter(async (payload) => { sent.push(payload.goals[0].title); throw Error("offline"); });
  writer.recordServerSnapshot("u", snapshot("A"));
  await assert.rejects(writer.enqueue("u", snapshot("B")), /offline/);
  await writer.enqueue("u", snapshot("A"));
  await writer.waitForWrites("u");
  assert.deepEqual(sent, ["B"]);
});

test("payload capture excludes virtual rows and prevents caller mutation", async () => {
  let received: PlannerSnapshot | undefined;
  const writer = createPlannerSnapshotWriter(async (payload) => { received = payload; });
  const payload = snapshot("A");
  payload.assignments = [{ id: "generated:g:2026-11-08", goalId: "g", date: "2026-11-08", completed: false, generated: true }];
  const saving = writer.enqueue("u", payload);
  payload.goals[0].title = "mutated";
  await saving;
  assert.equal(received?.goals[0].title, "A");
  assert.deepEqual(received?.assignments, []);
});

test("parent deletion detaches surviving children while keeping them", async () => {
  let received: PlannerSnapshot | undefined;
  const writer = createPlannerSnapshotWriter(async (payload) => { received = payload; });
  const child = { ...snapshot("child").goals[0], parentGoalId: "removed-parent" };
  await writer.enqueue("u", { goals: [child], assignments: [] });
  assert.equal(received?.goals[0].id, "g");
  assert.equal(received?.goals[0].parentGoalId, undefined);
});
