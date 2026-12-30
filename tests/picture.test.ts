import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { pictureOf } from "../src/features/cookbook/lib/picture";
import { COURSES, type Course } from "../src/features/cookbook/lib/recipe";

const of = (title: string, course: Course = "Main", ingredients: string[] = []) => pictureOf({ title, course, ingredients });
test("a dish gets a drawing that looks like it", () => {
  assert.deepEqual([of("Mom's schnitzel"), of("Chicken soup", "Soup"), of("Split pea soup", "Soup"), of("Cheesecake", "Cake"), of("Potato kugel", "Sides"), of("Potato latkes", "Sides"), of("Shepherd's pie"), of("Apple pie", "Dessert"), of("Hummus", "Dips"), of("Red pepper dip", "Dips"), of("Chicken and rice")],
    ["schnitzel", "soup", "soup-green", "cheesecake", "kugel", "latkes", "baked", "pie", "dip-beige", "dip-red", "drumsticks"]);
  assert.equal(of("Friday special", "Main", ["2 onions", "4 lb brisket"]), "brisket", "without a clue in the name, what's in it decides");
});
test("every drawing is there, and every one is used", () => {
  const used = new Set([...SAMPLES.map(pictureOf), ...COURSES.map(c => of("", c))]);
  for (const picture of used) assert.ok(existsSync(`public/dishes/${picture}.svg`), picture);
  assert.deepEqual(readdirSync("public/dishes").map(f => f.replace(".svg", "")).filter(p => !used.has(p as never)), []);
  assert.ok(used.size > 35);
});
