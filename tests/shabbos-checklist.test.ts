import test from "node:test";
import assert from "node:assert/strict";
import { checklistFor, defaultChecklist } from "../src/features/shabbos/lib/checklist";

test("ticks belong to one Shabbos; the list carries over", () => {
  const list = { ...defaultChecklist(), doneFor: "Sat Dec 26 2026", done: ["default-0"] };
  assert.deepEqual(checklistFor(list, "Sat Dec 26 2026").done, ["default-0"]);
  const next = checklistFor(list, "Sat Jan 02 2027");
  assert.deepEqual(next.done, []);
  assert.deepEqual(next.items, list.items);
});
