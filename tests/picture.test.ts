import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { pictureOf } from "../src/features/cookbook/lib/picture";
import { COURSES, type Course, type Kind } from "../src/features/cookbook/lib/recipe";

const of = (title: string, course: Course = "Main", ingredients: string[] = [], kind: Kind = "meat") => pictureOf({ title, course, kind, ingredients });
test("a dish gets a drawing that looks like it", () => {
  assert.deepEqual([of("Mom's schnitzel"), of("Chicken soup", "Soup"), of("Split pea soup", "Soup"), of("Cheesecake", "Cake"), of("Potato kugel", "Sides"), of("Potato latkes", "Sides"), of("Shepherd's pie"), of("Apple pie", "Dessert"), of("Hummus", "Dips"), of("Red pepper dip", "Dips"), of("Chicken and rice")],
    ["schnitzel", "soup", "soup-green", "cheesecake", "kugel", "latkes", "baked", "pie", "dip-beige", "dip-red", "drumsticks"]);
  assert.equal(of("Friday special", "Main", ["2 onions", "4 lb brisket"]), "brisket", "without a clue in the name, what's in it decides");
});
test("a dish without a clue gets a covered pot, and meat is only drawn on a meat dish", () => {
  for (const kind of ["meat", "dairy", "pareve"] as const) assert.equal(of("", "Main", [], kind), "covered", kind);
  assert.equal(of("Friday special", "Main", ["1 chicken"]), "chicken");
  for (const title of ["Mock chicken", "Vegetable stew", "Mushroom brisket", "Tofu drumsticks"]) for (const kind of ["dairy", "pareve"] as const) assert.ok(!["chicken", "drumsticks", "brisket", "duck", "stew"].includes(of(title, "Main", [], kind)), `${kind} ${title}`);
  assert.deepEqual([of("Eggplant bake", "Main", [], "dairy"), of("Tofu stir fry", "Main", [], "pareve"), of("Baked ziti", "Main", [], "dairy")], ["baked", "vegetables", "pasta"]);
});
test("every drawing is there, and every one is used", () => {
  const used = new Set([...SAMPLES.map(pictureOf), ...COURSES.map(c => of("", c))]);
  for (const picture of used) assert.ok(existsSync(`public/dishes/${picture}.svg`), picture);
  assert.deepEqual(readdirSync("public/dishes").map(f => f.replace(".svg", "")).filter(p => !used.has(p as never)), []);
  assert.ok(used.size > 35);
});
