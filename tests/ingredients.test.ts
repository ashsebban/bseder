import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { addUp, amountOf, readIngredient, sameKey, writeIngredient } from "../src/features/cookbook/lib/ingredient";
import { addToShopping, isOnList } from "../src/features/cookbook/lib/recipe";
import { combine, rewrite } from "../src/features/shopping/lib/combine";
import { mergePlans } from "../src/features/shabbos/lib/merge-plan";
import { buyAgain, clearCart, planSchema, shoppingText, type ShabbosPlan, type ShoppingItem } from "../src/features/shabbos/lib/plan";

const read = (text: string) => { const { amount, unit, item } = readIngredient(text); return [amount, unit, item]; };
test("an ingredient is split into an amount, a measurement and an item", () => {
  const cases: [string, string, string, string][] = [
    ["1 tsp sea salt", "1", "tsp", "sea salt"], ["6 carrots", "6", "", "carrots"], ["1 1/2 lbs. baby potatoes", "1 1/2", "lb", "baby potatoes"],
    ["1½ cups flour", "1 1/2", "cup", "flour"], ["500g flour", "500", "g", "flour"], ["2 cans of chickpeas", "2", "can", "chickpeas"], ["2-3 carrots", "2-3", "", "carrots"],
    ["kosher salt, to taste", "", "", "kosher salt, to taste"], ["7up", "", "", "7up"], ["2 cans", "2", "", "cans"], ["1 large egg", "1", "", "large egg"], ["2% milk", "", "", "2% milk"], ["0 carrots", "", "", "0 carrots"],
  ];
  for (const [text, ...want] of cases) assert.deepEqual(read(text), want, text);
  assert.deepEqual(["1/2", "2-3", "1.5", "", "a few", "1/0", "0"].map(amountOf), [0.5, 3, 1.5, null, null, null, null]);
});
test("opening an ingredient to change it and closing it keeps its words", () => {
  for (const text of [...SAMPLES.flatMap(r => r.ingredients), "2 bunches dill", "1/2 cup sugar", "1 1/2 cups sugar", "salt", "2-3 carrots"]) assert.equal(writeIngredient(readIngredient(text)), text);
  assert.equal(writeIngredient({ amount: " 2 ", unit: "cup", item: " flour " }), "2 cups flour");
});
test("the same thing is added up", () => {
  const cases: [string[], string][] = [
    [["4 carrots", "6 carrots"], "10 carrots"], [["1 onion", "1 onion"], "2 onions"], [["2 onions, diced", "1 large onion"], "3 onions"], [["1 potato", "1 potato"], "2 potatoes"],
    [["1 tsp sea salt", "2 tsp sea salt"], "3 tsp sea salt"], [["1/4 cup honey", "2 tbsp honey"], "6 tbsp honey"], [["1/2 cup honey", "1/2 cup honey"], "1 cup honey"], [["3/4 cup sugar", "1 cup sugar"], "1 3/4 cups sugar"],
    [["1 cup honey", "1 tsp honey"], "1 1/8 cups honey"], [["12 oz pasta", "1 lb pasta"], "1 3/4 lb pasta"], [["1 kg flour", "500 g flour"], "1 1/2 kg flour"], [["1/3 cup oil", "1/4 cup oil"], "5/8 cup oil"],
    [["4 garlic cloves", "3 cloves garlic"], "7 cloves garlic"], [["1 can chickpeas", "1 can chickpeas"], "2 cans chickpeas"], [["2-3 carrots", "4 carrots"], "7 carrots"],
    [["2 onions", "1 cup onion"], "2 onions + 1 cup"], [["1 lb flour", "2 cups flour"], "1 lb + 2 cups flour"], [["dill", "Dill"], "dill"], [["2-3 carrots"], "2-3 carrots"], [["1 bay leaf", "1 bay leaf"], "2 bay leaves"],
    [["2 cherries", "1 cherry"], "3 cherries"], [["1 red pepper", "1 red pepper"], "2 red peppers"], [["1 chicken, cut in 8", "1 chicken"], "2 chickens"],
  ];
  for (const [texts, want] of cases) { assert.equal(new Set(texts.map(sameKey)).size, 1, texts.join(" / ")); assert.equal(addUp(texts), want); }
});
test("different things stay apart", () => {
  for (const [a, b] of [["2 onions", "2 red onions"], ["1 tsp sea salt", "1 tsp kosher salt"], ["carrots", "4 carrots"], ["2 lb chicken, bone in", "2 lb chicken"], ["2 peppers", "1 tsp black pepper"], ["1 can crushed tomatoes", "2 tomatoes"]] as const) assert.notEqual(sameKey(a), sameKey(b), a + " / " + b);
});

const soup = { id: "soup", title: "Soup", ingredients: ["4 carrots", "1 parsnip"] }, kugel = { id: "kugel", title: "Kugel", ingredients: ["6 carrots"] };
const empty: ShabbosPlan = { meals: [], shopping: [] };
let n = 0;
const newId = () => "n" + n++;
const both = () => addToShopping(addToShopping(empty, soup, soup.ingredients, newId), kugel, kugel.ingredients, newId);
test("two dishes that need carrots make one line for both", () => {
  const lines = combine(both().shopping);
  assert.deepEqual(lines.map(l => [l.text, l.dishes.map(d => d.title)]), [["10 carrots", ["Soup", "Kugel"]], ["1 parsnip", ["Soup"]]]);
  assert.equal(shoppingText(both().shopping, []), "• 10 carrots\n• 1 parsnip");
});
test("two people adding a dish at the same moment still get the right total", () => {
  const merged = mergePlans(empty, addToShopping(empty, soup, ["4 carrots"], newId), addToShopping(empty, kugel, ["6 carrots"], newId));
  assert.deepEqual(combine(merged.shopping).map(l => l.text), ["10 carrots"]);
});
test("what's in the cart, or at another store, isn't added in", () => {
  const item = (id: string, more: Partial<ShoppingItem>): ShoppingItem => ({ id, text: "2 carrots", done: false, ...more });
  assert.equal(combine([item("a", {}), item("b", { done: true }), item("c", { store: "Costco" })]).length, 3);
  const atStore: ShabbosPlan = { ...empty, shopping: [item("a", { store: "Costco" })] };
  assert.deepEqual(combine(addToShopping(atStore, kugel, ["6 carrots"], newId).shopping).map(l => [l.text, l.store]), [["8 carrots", "Costco"]]);
});
test("a rewritten line is one item for the same dishes, and adding a dish again knows it's there", () => {
  const plan = both(), shopping = rewrite(plan.shopping, combine(plan.shopping)[0]!, "2 bags carrots"), next = { ...plan, shopping };
  assert.equal(planSchema.safeParse(next).success, true);
  assert.deepEqual(combine(planSchema.parse(next).shopping).map(l => [l.text, l.dishes.length]), [["2 bags carrots", 2], ["1 parsnip", 1]]);
  assert.equal(isOnList(next, "kugel", "6 carrots"), true);
  assert.equal(isOnList(next, "other", "6 carrots"), false);
});
test("clearing the cart remembers one line, and doesn't offer what is on the list", () => {
  const plan = both(), done = plan.shopping.map(i => ({ ...i, done: true })), cleared = clearCart({ ...plan, shopping: done }, done);
  assert.deepEqual(cleared.bought?.map(b => b.text), ["10 carrots", "1 parsnip"]);
  assert.deepEqual(buyAgain(addToShopping(cleared, kugel, kugel.ingredients, newId)).map(b => b.text), ["1 parsnip"]);
});
