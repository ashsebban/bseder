import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { groupOf, sectionsOf } from "../src/features/cookbook/lib/sections";
import { COURSES, type Course } from "../src/features/cookbook/lib/recipe";

const dish = (title: string, course: Course = "Main", ingredients: string[] = ["1 onion"]) => ({ title, course, ingredients });
test("a main goes in the group people would look in", () => {
  const cases: [string, string[], string][] = [
    ["Friday roast chicken", [], "Chicken"], ["Schnitzel", [], "Chicken"], ["Slow sweet brisket", [], "Beef"], ["Sweet and sour meatballs", ["2 lb ground beef"], "Meatballs and ground meat"], ["Orange glazed duck", [], "Duck and turkey"],
    ["Baked ziti", [], "Pasta"], ["Penne alla vodka", ["1 onion"], "Pasta"], ["Sunday supper", ["1 tbsp chicken soup powder", "3 lb brisket"], "Beef"], ["Honey garlic something", ["2 onions", "8 chicken legs"], "Chicken"], ["Surprise", ["1 onion"], "More"], ["Turkey burgers", [], "Duck and turkey"],
  ];
  for (const [title, ingredients, want] of cases) assert.equal(groupOf(dish(title, "Main", ingredients)), want, title);
  assert.deepEqual([groupOf(dish("Warm fruit compote", "Dessert", ["4 apples", "2 cups frozen strawberries"])), groupOf(dish("Mandelbrot", "Dessert"))], ["More", "Cookies and bars"]);
  assert.deepEqual([groupOf(dish("Yeshivish", "Cholent")), groupOf(dish("Lemon salmon", "Fish")), groupOf(dish("Lentil", "Soup"))], ["Cholent", "Fish", null]);
});
test("sections come in order, hold every dish once, and leave out what's empty", () => {
  const all = [dish("Apple kugel", "Sides"), dish("Overnight", "Cholent"), dish("Chocolate cake", "Cake"), dish("Schnitzel"), dish("Hummus", "Dips"), dish("Roast chicken"), dish("Chewy cookies", "Dessert")], found = sectionsOf(all);
  assert.deepEqual(found.map(s => s.name), ["Mains", "Dips and appetizers", "Sides", "Desserts"]);
  assert.deepEqual(found[0]!.groups.map(g => [g.name, g.dishes.map(d => d.title)]), [["Chicken", ["Schnitzel", "Roast chicken"]], ["Cholent", ["Overnight"]]]);
  assert.deepEqual(found[1]!.groups, []);
  assert.deepEqual(sectionsOf([dish("Surprise"), dish("Mystery"), dish("Duck"), dish("Brisket"), dish("Steak")])[0]!.groups.map(g => g.name), ["Beef", "Duck and turkey", "More"], "the fullest first, and what fits nowhere last");
  for (const s of found) if (s.groups.length) assert.equal(s.groups.reduce((n, g) => n + g.dishes.length, 0), s.dishes.length, s.name);
  // Every course has a place, so no dish can go missing.
  const every = COURSES.map(c => dish(c, c)), placed = sectionsOf(every).flatMap(s => s.dishes);
  assert.equal(placed.length, COURSES.length);
  assert.equal(new Set(placed).size, COURSES.length);
  assert.equal(sectionsOf(SAMPLES).flatMap(s => s.dishes).length, SAMPLES.length);
});
