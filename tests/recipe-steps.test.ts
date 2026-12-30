import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { amountText, readIngredient } from "../src/features/cookbook/lib/ingredient";
import { aboutText, type Recipe } from "../src/features/cookbook/lib/recipe";
import { changeStep, dropStep, openSteps } from "../src/features/cookbook/lib/steps";

test("there is always an empty step to write in", () => {
  assert.deepEqual(openSteps([]), [""]);
  assert.deepEqual(changeStep([""], 0, "Peel."), { steps: ["Peel.", ""], at: null });
  assert.deepEqual(dropStep(["Peel.", "", "Bake.", ""], 1), { steps: ["Peel.", "Bake.", ""], at: 0 });
  assert.deepEqual(dropStep(["", ""], 0), { steps: [""], at: 0 });
});
test("Enter goes to the next step, and makes one when there is none to go to", () => {
  assert.deepEqual(changeStep(["Peel.", ""], 0, "Peel.\n"), { steps: ["Peel.", ""], at: 1 });
  assert.deepEqual(changeStep(["Peel.", "Bake.", ""], 0, "Peel.\n"), { steps: ["Peel.", "", "Bake.", ""], at: 1 });
  assert.deepEqual(changeStep(["Peel. Chop.", ""], 0, "Peel.\n Chop."), { steps: ["Peel.", "Chop.", ""], at: 1 });
  assert.deepEqual(changeStep(["Peel.", ""], 1, "\n"), { steps: ["Peel.", ""], at: null });
});
test("a pasted list is a step for each line, without its numbers", () => {
  assert.deepEqual(changeStep([""], 0, "1. Peel.\n\n2. Chop.\r\n3. Bake."), { steps: ["Peel.", "Chop.", "Bake.", ""], at: 2 });
});
test("a recipe says what it is in a sentence, and prints amounts like a book", () => {
  const [soup, , cake] = SAMPLES as [Recipe, Recipe, Recipe];
  assert.equal(aboutText(soup), "Meat soup for 8, ready in 2 hr 30 min");
  assert.equal(aboutText({ ...cake, serves: null, minutes: null }), "Pareve dessert");
  assert.deepEqual(["1 1/2 cups flour", "1/2 tsp salt", "6 carrots", "2-3 onions", "salt, to taste", "1/16 tsp saffron"].map(t => amountText(readIngredient(t))), ["1½ cups", "½ tsp", "6", "2-3", "", "1/16 tsp"]);
});
