import test from "node:test";
import assert from "node:assert/strict";
import { parseGoalSnapshot } from "../src/features/goals/lib/goal-api-validation";

const goal = (id = "custom-id") => ({ id, title: "Goal", cadence: "daily", type: "binary", status: "ongoing" });
test("goal validation accepts browser preset ids and deduplicates relations", () => {
  const parsed = parseGoalSnapshot({ goals: [{ ...goal("__pack_tefillin__"), activeDays: ["Mon", "Mon"], exclusions: ["Yom_Kippur", "Yom_Kippur"] }] });
  assert.deepEqual(parsed?.[0].activeDays, ["Mon"]);
  assert.deepEqual(parsed?.[0].exclusions, ["Yom_Kippur"]);
});
test("one invalid goal rejects a complete replace snapshot before mutation", () => {
  for (const invalid of [null, {}, { ...goal(), title: "" }, { ...goal(), cadence: "invalid" }, { ...goal(), target: 1.5 }, { ...goal(), startDate: "2026-02-30" }]) {
    assert.equal(parseGoalSnapshot([goal("first"), invalid]), null);
  }
});
test("duplicate goal and milestone ids are rejected", () => {
  assert.equal(parseGoalSnapshot([goal(), goal()]), null);
  assert.equal(parseGoalSnapshot([{ ...goal("a"), milestones: [{ id: "m", label: "one" }] }, { ...goal("b"), milestones: [{ id: "m", label: "two" }] }]), null);
});
test("parent hierarchy must be complete and acyclic", () => {
  assert.ok(parseGoalSnapshot([{ ...goal("child"), parentGoalId: "parent" }, goal("parent")]));
  assert.equal(parseGoalSnapshot([{ ...goal(), parentGoalId: "absent" }]), null);
  assert.equal(parseGoalSnapshot([{ ...goal("a"), parentGoalId: "b" }, { ...goal("b"), parentGoalId: "a" }]), null);
});
test("goal dates and integers must fit the database and legacy milestone dates remain valid", () => {
  assert.equal(parseGoalSnapshot([{ ...goal(), startDate: "0001-01-01" }]), null);
  assert.equal(parseGoalSnapshot([{ ...goal(), target: 2_147_483_648 }]), null);
  assert.equal(parseGoalSnapshot([{ ...goal(), startDate: "2026-06-02", endDate: "2026-06-01" }]), null);
  assert.ok(parseGoalSnapshot([{ ...goal(), milestones: [{ id: "m", label: "Done", completedDate: "2026-06-01" }] }]));
});
