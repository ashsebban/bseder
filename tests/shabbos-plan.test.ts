import test from "node:test";
import assert from "node:assert/strict";
import { copyFrom, mealIn, mealsFor, planSchema, type ShabbosPlan } from "../src/features/shabbos/lib/plan";

const labels = (from: string, to: string, yk = false) => mealsFor(new Date(from + "T12:00:00"), new Date(to + "T12:00:00"), yk).map(m => m.label);
test("the meals follow the days", () => {
  assert.deepEqual(labels("2026-12-26", "2026-12-26"), ["Friday night", "Shabbos lunch", "Seudah shlishis"]);
  // Yom Tov on Thursday and Friday, straight into Shabbos.
  assert.deepEqual(labels("2027-04-22", "2027-04-24"), ["Wednesday night", "Thursday lunch", "Thursday night", "Friday lunch", "Friday night", "Shabbos lunch", "Seudah shlishis"]);
  assert.deepEqual(labels("2027-10-11", "2027-10-11", true), ["Before the fast", "Break fast"]);
  for (const m of mealsFor(new Date(2027, 3, 22), new Date(2027, 3, 24), false)) assert.ok(planSchema.safeParse({ meals: [{ id: m.id, guests: [], dishes: [] }], shopping: [] }).success, m.id);
});
test("copying brings the food unticked, without guests or doubles", () => {
  const before: ShabbosPlan = { meals: [{ id: "night-0", guests: [{ id: "g", name: "Rivky" }], dishes: [{ id: "a", text: "Soup", done: true }, { id: "b", text: "Kugel", done: false }] }], shopping: [{ id: "c", text: "Grape juice", done: true }] };
  const now: ShabbosPlan = { meals: [{ id: "night-0", guests: [], dishes: [{ id: "x", text: "soup", done: false }] }], shopping: [] };
  let n = 0;
  const next = copyFrom(before, now, mealsFor(new Date(2026, 11, 26), new Date(2026, 11, 26), false), () => "new" + n++);
  assert.deepEqual(mealIn(next, "night-0").dishes.map(d => [d.text, d.done]), [["soup", false], ["Kugel", false]]);
  assert.deepEqual(mealIn(next, "night-0").guests, []);
  assert.deepEqual(next.shopping.map(i => [i.text, i.done]), [["Grape juice", false]]);
});
test("made-up or oversized plans are refused", () => {
  assert.equal(planSchema.safeParse({ meals: [], shopping: [{ id: "a", text: "x".repeat(121), done: false }] }).success, false);
  assert.equal(planSchema.safeParse({ meals: [{ id: "../x", guests: [], dishes: [] }], shopping: [] }).success, false);
});
