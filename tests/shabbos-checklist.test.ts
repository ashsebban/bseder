import test from "node:test";
import assert from "node:assert/strict";
import { firstChecklist } from "../src/features/shabbos/lib/checklist";
import { nextTodo } from "../src/features/shabbos/lib/plan";

test("a list made on this device is where the saved one begins, with only this Shabbos's ticks", () => {
  const saved = JSON.stringify({ items: [{ id: "a", text: "Buy flowers" }, { id: "b", text: "Cook" }, { id: "", text: "bad" }], doneFor: "Sat Dec 26 2026", done: ["a"] });
  assert.deepEqual(firstChecklist(saved, "Sat Dec 26 2026"), [{ id: "a", text: "Buy flowers", done: true }, { id: "b", text: "Cook", done: false }]);
  assert.equal(firstChecklist(saved, "Sat Jan 02 2027").some(i => i.done), false);
  for (const none of [null, "{", "[]", '{"items":1}']) assert.equal(firstChecklist(none, "x").length, 5);
});
test("the list carries over with the ticks cleared", () => {
  assert.deepEqual(nextTodo([{ id: "a", text: "Cook", done: true }]), [{ id: "a", text: "Cook", done: false }]);
  assert.equal(nextTodo(undefined), undefined);
});
