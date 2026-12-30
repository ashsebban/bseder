import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { addUp, amountOf, readIngredient, sameKey, scale, usedIn, writeIngredient } from "../src/features/cookbook/lib/ingredient";
import { addToShopping, onList, scaled } from "../src/features/cookbook/lib/recipe";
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
  assert.ok(onList(next, "kugel", "6 carrots", kugel.ingredients));
  assert.equal(onList(next, "other", "6 carrots", ["6 carrots"]), undefined);
});
test("clearing the cart remembers one line, and doesn't offer what is on the list", () => {
  const plan = both(), done = plan.shopping.map(i => ({ ...i, done: true })), cleared = clearCart({ ...plan, shopping: done }, done);
  assert.deepEqual(cleared.bought?.map(b => b.text), ["10 carrots", "1 parsnip"]);
  assert.deepEqual(buyAgain(addToShopping(cleared, kugel, kugel.ingredients, newId)).map(b => b.text), ["1 parsnip"]);
});
test("amounts for more or fewer people can be measured", () => {
  const cases: [string, number, string][] = [
    ["4 carrots", 2, "8 carrots"], ["1 onion", 2, "2 onions"], ["2 onions, diced", 0.5, "1 onion, diced"], ["1 large egg", 3, "3 large eggs"], ["2 eggs", 14 / 8, "4 eggs"], ["3 eggs", 0.5, "2 eggs"], ["1 egg", 0.25, "1 egg"],
    ["1/4 cup honey", 0.5, "2 tbsp honey"], ["1/4 cup honey", 14 / 8, "7 tbsp honey"], ["1/3 cup oil", 2, "2/3 cup oil"], ["1 3/4 cups sugar", 2, "3 1/2 cups sugar"], ["2 cups flour", 1.5, "3 cups flour"], ["12 cups water", 14 / 8, "21 cups water"],
    ["1 tbsp salt", 0.5, "1 1/2 tsp salt"], ["1 tsp salt", 3, "1 tbsp salt"], ["2 tbsp oil", 2, "1/4 cup oil"], ["1/2 tsp pepper", 0.5, "1/4 tsp pepper"], ["1/8 tsp nutmeg", 0.25, "1/8 tsp nutmeg"], ["1/2 tsp pepper", 14 / 8, "1 tsp pepper"],
    ["3 lb chicken pieces, bone in", 14 / 8, "5 1/4 lb chicken pieces, bone in"], ["1/2 lb beef", 0.5, "4 oz beef"], ["500 g flour", 3, "1 1/2 kg flour"], ["1 can (14 oz) chickpeas", 2, "2 cans (14 oz) chickpeas"], ["1 bunch dill", 2, "2 bunches dill"],
    ["4 garlic cloves", 14 / 8, "7 garlic cloves"], ["2-3 carrots", 2, "4-6 carrots"], ["1-2 tbsp honey", 0.5, "1/2-1 tbsp honey"], ["salt, to taste", 5, "salt, to taste"], ["2% milk", 2, "2% milk"], ["2 cookies", 0.5, "1 cookie"], ["2 cherries", 0.5, "1 cherry"], ["2 potatoes", 0.5, "1 potato"],
  ];
  for (const [text, times, want] of cases) assert.equal(scale(text, times), want, `${text} x ${times}`);
  for (const text of SAMPLES.flatMap(r => r.ingredients)) {
    assert.equal(scale(text, 1), text);
    // Rounding never turns a recipe into a different one.
    for (const times of [0.5, 0.75, 1.25, 1.5, 14 / 8, 2, 3, 5]) {
      const size: Record<string, number> = { tbsp: 3, cup: 48, lb: 16 }, sum = (t: string) => { const r = readIngredient(t); return amountOf(r.amount)! * (size[r.unit] ?? 1); };
      // Half of one egg is still an egg.
      const { unit, amount } = readIngredient(text);
      if (!unit && amountOf(amount)! <= 1 && times < 1) continue;
      // An eighth of a teaspoon is as fine as a spoon gets.
      if (unit === "tsp" && amountOf(amount)! <= 1 / 4) continue;
      const got = sum(scale(text, times)) / (sum(text) * times);
      assert.ok(got > 0.74 && got < 1.35, `${text} x ${times} is ${scale(text, times)}`);
    }
  }
});
test("a step shows the amounts of what it talks about", () => {
  const [chicken, , cake] = SAMPLES;
  assert.deepEqual(usedIn(chicken!.steps[0]!, chicken!.ingredients), ["3 lb chicken pieces, bone in", "12 cups water"]);
  assert.deepEqual(usedIn(chicken!.steps[1]!, chicken!.ingredients), ["4 carrots", "2 onions", "1 parsnip", "4 garlic cloves", "1 tbsp kosher salt", "1/2 tsp black pepper"]);
  assert.deepEqual(usedIn(cake!.steps[2]!, cake!.ingredients), ["2 eggs", "1 cup oat milk", "1/2 cup vegetable oil", "2 tsp vanilla"]);
  assert.deepEqual(usedIn("Line a baking sheet.", ["2 tsp baking powder", "1 tsp baking soda"]), []);
  assert.deepEqual(usedIn("Whisk in the baking powder.", ["2 tsp baking powder"]), ["2 tsp baking powder"]);
});
test("a dish made for more people isn't put on the shopping list twice", () => {
  const big = { ...kugel, ...scaled({ serves: 8, ingredients: kugel.ingredients }, 2) }, list = addToShopping(empty, big, big.ingredients, newId);
  assert.deepEqual(list.shopping.map(i => i.text), ["12 carrots"]);
  assert.equal(addToShopping(list, kugel, kugel.ingredients, newId).shopping.length, 1);
  // Sugar for the cake and sugar for the top are two lines, and one doesn't stand for the other.
  const cake = { id: "cake", title: "Cake", ingredients: ["1 cup sugar", "1/4 cup sugar"] }, first = addToShopping(empty, cake, ["1 cup sugar"], newId);
  assert.equal(addToShopping(first, cake, ["1/4 cup sugar"], newId).shopping.length, 2);
});
