import test from "node:test";
import assert from "node:assert/strict";
import { addPlan, changedIds, mergePlans } from "../src/features/shabbos/lib/merge-plan";
import { planSchema, type ShabbosPlan } from "../src/features/shabbos/lib/plan";

const item = (id: string, text = id, more: object = {}) => ({ id, text, done: false, ...more });
const plan = (shopping: ShabbosPlan["shopping"], more: Partial<ShabbosPlan> = {}): ShabbosPlan => ({ meals: [], shopping, ...more });
const names = (p: ShabbosPlan) => p.shopping.map(i => i.text + (i.done ? " ✓" : "") + (i.store ? " @" + i.store : ""));

test("two people changing one list keep both changes", () => {
  const base = plan([item("milk"), item("wine"), item("foil")]);
  const mine = plan([item("milk", "milk", { done: true }), item("foil"), item("eggs")]); // ticked milk, removed wine, added eggs
  const theirs = plan([item("milk", "milk", { store: "Costco" }), item("wine"), item("foil"), item("fish")]); // moved milk, added fish
  assert.deepEqual(names(mergePlans(base, mine, theirs)), ["milk ✓ @Costco", "foil", "fish", "eggs"]);
  assert.deepEqual(names(mergePlans(base, base, plan([item("milk")]))), ["milk"], "what they removed stays removed");
  assert.deepEqual(names(mergePlans(base, mine, base)), names(mine), "with nothing changed there, it is just my list");
  const moved = plan([item("milk", "milk", { store: "Costco" })]);
  assert.deepEqual(names(mergePlans(moved, plan([item("milk", "milk", { store: undefined })]), moved)), ["milk"], "taking the store off works");
});
test("meals and stores are combined too", () => {
  const base = plan([], { meals: [{ id: "night-0", guests: [{ id: "r", name: "Rivky" }], dishes: [] }], stores: ["Costco", "Bakery"] });
  const mine = plan([], { meals: [{ id: "night-0", guests: [{ id: "r", name: "Rivky" }], dishes: [item("soup")] }], stores: ["Costco", "Bakery", "Butcher"] });
  const theirs = plan([], { meals: [{ id: "night-0", guests: [], dishes: [item("kugel")] }, { id: "day-0", guests: [{ id: "d", name: "Dovid" }], dishes: [] }], stores: ["Costco"] });
  const both = mergePlans(base, mine, theirs);
  assert.deepEqual(both.meals.map(m => [m.id, m.guests.map(g => g.name), m.dishes.map(d => d.text)]), [["night-0", [], ["kugel", "soup"]], ["day-0", ["Dovid"], []]]);
  assert.deepEqual(both.stores, ["Costco", "Butcher"]);
  assert.equal(planSchema.safeParse(both).success, true);
});
test("joining adds what you had, once", () => {
  assert.deepEqual(names(addPlan(plan([item("a", "Challah")]), plan([item("b", "challah"), item("c", "Wine")]))), ["Challah", "Wine"]);
});
test("two people ticking the getting-ready list keep both ticks", () => {
  const todo = [item("a"), item("b")];
  const done = (id: string) => plan([], { todo: todo.map(i => i.id === id ? { ...i, done: true } : i) });
  assert.deepEqual(mergePlans(plan([], { todo }), done("a"), done("b")).todo?.map(i => i.done), [true, true]);
  assert.deepEqual(addPlan(plan([], { todo: [item("ours")] }), plan([], { todo })).todo?.map(i => i.id), ["ours"]);
  assert.deepEqual(addPlan(plan([]), plan([], { todo })).todo?.length, 2);
});

test("what someone else added or changed can be pointed out", () => {
  const before = plan([item("milk"), item("wine", "wine", { store: undefined })]);
  assert.deepEqual(changedIds(before, plan([item("milk", "milk", { done: true }), item("wine"), item("eggs")])), ["milk", "eggs"]);
});
