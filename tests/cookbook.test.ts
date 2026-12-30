import test from "node:test";
import { readCooking } from "../src/features/cookbook/lib/cooking";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { addToMeal, addToShopping, clash, isStaple, EVERYTHING, linesOf, recipeSchema, recipeText, search, sift, timeText, type Recipe } from "../src/features/cookbook/lib/recipe";
import { copyFrom, mealIn, planSchema, type ShabbosPlan } from "../src/features/shabbos/lib/plan";

let n = 0;
const newId = () => "id" + n++;
const empty: ShabbosPlan = { meals: [], shopping: [] };
const [soup, , cake] = SAMPLES as [Recipe, Recipe, Recipe];
test("Beseder's recipes are whole, and say who they are from", () => {
  assert.equal(new Set(SAMPLES.map(r => r.id)).size, SAMPLES.length);
  assert.equal(new Set(SAMPLES.map(r => r.title)).size, SAMPLES.length);
  for (const r of SAMPLES) { assert.equal(recipeSchema.safeParse(r).success, true, r.title); assert.equal(r.from, "sample"); assert.match(r.id, /^sample-/); }
});
test("pasted lines lose their bullets and numbers but keep their amounts", () => {
  assert.deepEqual(linesOf("• 2 eggs\n\n- 1 1/2 cups flour\n  ▢ 3 carrots\r\n1. something"), ["2 eggs", "1 1/2 cups flour", "3 carrots", "1. something"]);
  assert.deepEqual(linesOf("1. Mix.\nStep 2: Bake.\n3) Eat.\n350 degrees is best.", true), ["Mix.", "Bake.", "Eat.", "350 degrees is best."]);
});
test("a recipe goes on a meal once, under its course, and is still linked when the menu is copied", () => {
  const plan = addToMeal(empty, "night-0", soup, newId);
  assert.deepEqual(mealIn(plan, "night-0").dishes.map(d => [d.text, d.course, d.recipe]), [[soup.title, "Soup", soup.id]]);
  assert.equal(addToMeal(plan, "night-0", soup, newId), plan);
  assert.equal(planSchema.safeParse(plan).success, true);
  const copied = copyFrom(plan, empty, [{ id: "night-0", label: "", courses: [] }], newId);
  assert.equal(mealIn(copied, "night-0").dishes[0]!.recipe, soup.id);
  assert.equal(mealIn(addToMeal(empty, "night-0", { ...soup, course: "Other" }, newId), "night-0").dishes[0]!.course, undefined);
});
test("only what isn't on the shopping list yet is added", () => {
  const list: ShabbosPlan = { meals: [], shopping: [{ id: "a", text: "4 Carrots", done: false }, { id: "b", text: "2 onions", done: true }] };
  assert.deepEqual(addToShopping(list, soup, ["4 carrots", "2 onions", "1 parsnip"], newId).shopping.map(i => [i.text, i.recipe?.id]), [["4 Carrots", soup.id], ["2 onions", undefined], ["2 onions", soup.id], ["1 parsnip", soup.id]]);
  const both = addToShopping(addToShopping(empty, soup, ["4 carrots"], newId), cake, ["4 carrots"], newId);
  assert.deepEqual(both.shopping.map(i => i.recipe?.id), [soup.id, cake.id], "another dish needs its own");
  assert.equal(addToShopping(both, soup, ["4 carrots"], newId).shopping.length, 2, "the same dish again doesn't");
  assert.equal(planSchema.safeParse(addToShopping(list, soup, soup.ingredients, newId)).success, true);
});
test("things most kitchens have start as not needed", () => {
  for (const have of ["1 tbsp kosher salt", "1/2 tsp black pepper", "2 cups flour", "1/2 cup vegetable oil", "12 cups water", "2 tsp vanilla"]) assert.equal(isStaple(have), true, have);
  for (const buy of ["2 red peppers", "3 lb chicken pieces, bone in", "1 cup oat milk", "2 eggs", "1/4 cup honey", "tuna (in oil)"]) assert.equal(isStaple(buy), false, buy);
});
test("meat and dairy on one meal is pointed out", () => {
  const plan = addToMeal(empty, "night-0", soup, newId), cheesecake: Recipe = { ...cake, id: "c", kind: "dairy" };
  assert.equal(clash(plan, "night-0", cheesecake, [...SAMPLES, cheesecake])?.id, soup.id);
  assert.equal(clash(plan, "night-0", cake, SAMPLES), undefined);
  assert.equal(clash(plan, "day-0", cheesecake, SAMPLES), undefined);
});
test("dishes with the word in their name come before ones with it as an ingredient", () => {
  const make = (id: string, title: string, minutes: number | null, stars: number, from = "you"): Recipe => ({ ...cake, id, title, minutes, stars, from });
  const list = [make("a", "Honey cake", null, 1), make("b", "Egg salad", 10, 5), make("c", "apple kugel 10", 60, 0), make("d", "Apple kugel 9", 30, 2, "Mali")];
  assert.deepEqual(search(list, "egg").map(r => r.id)[0], "b");
  assert.deepEqual(search(list, "mali").map(r => r.id), ["d"]);
  const by = (sort: "newest" | "name" | "stars" | "quick") => sift(list, { ...EVERYTHING, sort }).map(r => r.id).join("");
  assert.deepEqual([by("newest"), by("name"), by("stars"), by("quick")], ["abcd", "dcba", "bdac", "bdca"]);
  assert.deepEqual(list.map(r => r.id).join(""), "abcd", "the list itself keeps its order");
  assert.equal(sift(list, { ...EVERYTHING, kind: "meat" }).length, 0);
});
test("search looks at names and ingredients", () => {
  assert.deepEqual(search(SAMPLES, "honey mustard").map(r => r.id)[0], "sample-honey-mustard-chicken");
  assert.equal(sift(SAMPLES, { ...EVERYTHING, course: "Dessert" })[0], cake);
  assert.deepEqual([timeText(45), timeText(150), timeText(120)], ["45 min", "2 hr 30 min", "2 hr"]);
  assert.match(recipeText(cake), /^One Bowl Chocolate Cake\nPareve · serves 12 · 50 min\n\n• 2 cups flour/);
});
test("cooking picks up where it was, unless the recipe changed or a day went by", () => {
  const was = { times: 2, out: [0, 3], step: 2, isStep: true, recipe: "abc", at: 1000 }, saved = JSON.stringify(was);
  assert.deepEqual(readCooking(saved, "abc", 5000), was);
  assert.deepEqual([readCooking(saved, "changed", 5000), readCooking(saved, "abc", 1000 + 86_400_000), readCooking(null, "abc", 0), readCooking("{", "abc", 0), readCooking("{}", "abc", 0)], [null, null, null, null, null]);
});
