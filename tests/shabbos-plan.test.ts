import test from "node:test";
import assert from "node:assert/strict";
import { putBack, byCourse, addStore, buyAgain, byStore, clearCart, copyFrom, firstList, mealIn, mealsFor, planSchema, removeStore, shoppingText, storesFor, type ShabbosPlan } from "../src/features/shabbos/lib/plan";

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
  assert.deepEqual(next.shopping, [], "shopping has its own list");
});
test("made-up or oversized plans are refused", () => {
  assert.equal(planSchema.safeParse({ meals: [], shopping: [{ id: "a", text: "x".repeat(121), done: false }] }).success, false);
  assert.equal(planSchema.safeParse({ meals: [{ id: "../x", guests: [], dishes: [] }], shopping: [] }).success, false);
});

test("shopping is grouped by store, and stores carry over from the last list", () => {
  const item = (id: string, text: string, store?: string, done = false) => ({ id, text, done, store });
  const plan: ShabbosPlan = { meals: [], shopping: [item("a", "Wine", "Costco"), item("b", "Milk"), item("c", "Foil", "Costco", true)] };
  assert.deepEqual(storesFor(plan, ["Costco"]), ["Costco"]);
  const both = addStore(plan, ["Costco"], "Bakery");
  assert.deepEqual(both.stores, ["Costco", "Bakery"]);
  assert.equal(addStore(both, [], "bakery"), both, "the same store isn't added twice");
  assert.deepEqual(byStore(both.shopping, both.stores!).map(g => [g.store, g.items.map(i => i.text)]), [[undefined, ["Milk"]], ["Costco", ["Wine"]]]);
  assert.equal(shoppingText(both.shopping, both.stores!), "• Milk\n\nCostco:\n• Wine");
  const gone = removeStore(both, [], "Costco");
  assert.deepEqual([gone.stores, gone.shopping.map(i => i.store)], [["Bakery"], [undefined, undefined, undefined]]);
  assert.equal(planSchema.safeParse(both).success, true);
});

test("bought things can be added again, and the first list starts with what was left to buy", () => {
  const item = (id: string, text: string, done = false, store?: string) => ({ id, text, done, ...(store ? { store } : {}) });
  const plan: ShabbosPlan = { meals: [], shopping: [item("a", "Wine", true, "Costco"), item("b", "Milk")], bought: [{ text: "wine" }, { text: "Eggs" }] };
  const after = clearCart(plan, [plan.shopping[0]]);
  assert.deepEqual(after.shopping.map(i => i.text), ["Milk"]);
  assert.deepEqual(after.bought, [{ text: "Wine", store: "Costco" }, { text: "Eggs" }]);
  assert.deepEqual(buyAgain({ ...after, shopping: [item("c", "eggs")] }).map(b => b.text), ["Wine"]);
  assert.deepEqual(buyAgain(after, "Costco").map(b => b.text), ["Wine"]);
  assert.equal(planSchema.safeParse(after).success, true);
  const first = firstList([plan, { meals: [], shopping: [item("d", "milk"), item("e", "Fish")], stores: ["Costco"] }]);
  assert.deepEqual([first.shopping.map(i => i.text), first.stores], [["Milk", "Fish"], ["Costco"]]);
});

test("dishes sit under their course, also the ones from before there were courses", () => {
  const d = (id: string, text: string, course?: string) => ({ id, text, done: false, ...(course ? { course } : {}) });
  const menu = byCourse([d("a", "Brisket", "Main"), d("b", "Soup"), d("c", "Kugel"), d("d", "Chicken", "Main")], ["Soup", "Main"]);
  assert.deepEqual(menu.map(m => [m.course, m.dishes.map(x => x.text)]), [["Soup", ["Soup"]], ["Main", ["Brisket", "Chicken"]], [undefined, ["Kugel"]]]);
});

test("something removed goes back where it was, once", () => {
  const [a, b, c] = ["a", "b", "c"].map(id => ({ id }));
  assert.deepEqual(putBack([a, c], b, 1), [a, b, c]);
  assert.deepEqual(putBack([a], c, 5), [a, c]);
  assert.deepEqual(putBack([a, b], b, 0), [a, b]);
});
