import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { sameKey } from "../src/features/cookbook/lib/ingredient";
import { readPasted } from "../src/features/cookbook/lib/paste";
import { recipeText } from "../src/features/cookbook/lib/recipe";

test("a recipe sent from Beseder comes back the same", () => {
  for (const r of SAMPLES) {
    const found = readPasted(recipeText(r));
    assert.deepEqual([found.title, found.kind, found.serves, found.minutes, found.ingredients, found.steps, found.note, found.left], [r.title, r.kind, r.serves, r.minutes, r.ingredients, r.steps, r.note, []]);
  }
});
test("the course comes from the name", () => {
  const course = (title: string) => readPasted(`${title}\n1 onion\n1 tsp salt\nBake for an hour.`).course;
  assert.deepEqual(["One pan chicken and rice", "Rice pilaf", "Shepherd’s pie", "Apple pie"].map(course), ["Main", "Sides", "Main", "Dessert"]);
});
test("words a phone read from a picture", () => {
  // What a text reader really gave back, with ½ read as %. That one is pointed out, not guessed at.
  const found = readPasted("Honey Tzimmes\n\n6 carrots\n\n1/4 cup honey\n\n2 tbsp oil\n\n1% tsp salt\n\n1 1b sweet potatoes\n\nDirections\n\n1. Slice the carrots and sweet potatoes.\n2. Mix with the honey, oil and salt.\n\n3. Bake at 350°F for 45 minutes.");
  assert.deepEqual([found.title, found.course, found.check], ["Honey Tzimmes", "Sides", ["1% tsp salt"]]);
  assert.deepEqual(found.ingredients, ["6 carrots", "1/4 cup honey", "2 tbsp oil", "1% tsp salt", "1 lb sweet potatoes"]);
  assert.deepEqual(found.steps, ["Slice the carrots and sweet potatoes.", "Mix with the honey, oil and salt.", "Bake at 350°F for 45 minutes."]);
});
test("an old card: no headings, short measurements, and lines that end where the card did", () => {
  const found = readPasted("Bubby's Potato Kugel\n6 large potatoes\n2 onions\n1/2 c oil\n1 T salt\n1 t pepper\nl cup flour\nPreheat oven to 400. Grate potatoes\nand onions. Mix with eggs, oil, salt\nand pepper. Bake 1 hour until brown\non top.\nServes 8");
  assert.deepEqual(found.ingredients, ["6 large potatoes", "2 onions", "1/2 cup oil", "1 tbsp salt", "1 tsp pepper", "1 cup flour"]);
  assert.deepEqual(found.steps, ["Preheat oven to 400.", "Grate potatoes and onions.", "Mix with eggs, oil, salt and pepper.", "Bake 1 hour until brown on top."]);
  assert.equal(found.serves, 8);
});
test("a step is known by its words, not only by its verb", () => {
  const found = readPasted("Brisket\nServes 10\n5 lb brisket\n1% cups red wine\nsalt and pepper, to taste\na handful of fresh parsley, chopped\nLay the onions in a pan and\nput the brisket on top.\nCover and bake 3 hours.");
  assert.deepEqual(found.ingredients, ["5 lb brisket", "1% cups red wine", "salt and pepper, to taste", "a handful of fresh parsley, chopped"]);
  assert.deepEqual(found.steps, ["Lay the onions in a pan and put the brisket on top.", "Cover and bake 3 hours."]);
  // A verb that isn't on the list.
  assert.deepEqual(readPasted("Kugel\n6 potatoes\nShred all of the potatoes by hand\nBake for an hour.").steps[0], "Shred all of the potatoes by hand Bake for an hour.");
});
test("an old card with things to do between the ingredients", () => {
  const found = readPasted("CHOCOLATE CHIP COOKIES\n\nCream together:\n1 c. margarine\n1 c. brown sugar\nThen add:\n2 eggs\nGlaze:\n1 cup powdered sugar\nDrop on cookie sheet. Bake 350 for 10 min.");
  assert.deepEqual([found.title, found.course], ["Chocolate Chip Cookies", "Dessert"]);
  assert.deepEqual(found.ingredients, ["1 cup margarine", "1 cup brown sugar", "2 eggs", "1 cup powdered sugar (for the glaze)"]);
  assert.deepEqual([found.steps, found.left], [["Drop on cookie sheet. Bake 350 for 10 min."], ["Cream together:", "Then add:"]]);
});
test("a website: its buttons and stories are left out", () => {
  const found = readPasted("Jump to Recipe\nBest Ever Brisket\nMy grandmother made this every yom tov and the whole house smelled amazing.\n★★★★★\n4.9 from 120 votes\nPrep Time: 20 minutes | Cook Time: 3 hours 30 minutes | Servings: 10\nPrint Recipe\nIngredients\nUS Customary Metric 1x 2x 3x\n▢ 1 (5 lb) brisket\n▢ 3 onions, sliced\n▢ 1½ cups red wine\nFor the sauce:\n▢ ¼ cup honey\nInstructions\nHeat the oven to 325°F.\nLay the onions in a pan and put the brisket on top.\nNotes\nSlice it cold, against the grain.\nNutrition\nCalories: 450");
  assert.deepEqual([found.title, found.course, found.serves, found.minutes, found.note], ["Best Ever Brisket", "Main", 10, 230, "Slice it cold, against the grain."]);
  assert.deepEqual(found.ingredients, ["1 (5 lb) brisket", "3 onions, sliced", "1 1/2 cups red wine", "1/4 cup honey (for the sauce)"]);
  assert.deepEqual(found.steps, ["Heat the oven to 325°F.", "Lay the onions in a pan and put the brisket on top."]);
  assert.deepEqual(found.left, ["My grandmother made this every yom tov and the whole house smelled amazing.", "Calories: 450"]);
  assert.equal(sameKey("1/4 cup honey (for the sauce)"), sameKey("2 tbsp honey"), "still honey on the shopping list");
});
test("messages, columns and one long line", () => {
  const chat = readPasted("*Easy tuna salad*\n- 2 cans tuna\n- 1/4 cup mayo\n- 1 stalk celery, diced\nmix everything together and serve cold");
  assert.deepEqual([chat.title, chat.course, chat.ingredients.length, chat.steps], ["Easy tuna salad", "Salads", 3, ["mix everything together and serve cold"]]);
  const columns = readPasted("Rice\nIngredients\n1 cup\nrice\n2 cups\nwater\n1 tsp salt\nMethod\nStep 1\nBoil the water.\nStep 2\nAdd the rice and salt, lower the\nheat and cover for 18 minutes.");
  assert.deepEqual([columns.ingredients, columns.steps], [["1 cup rice", "2 cups water", "1 tsp salt"], ["Boil the water.", "Add the rice and salt, lower the heat and cover for 18 minutes."]]);
  const line = readPasted("Lemonade\nIngredients: 6 lemons, 1 cup sugar, 8 cups water\nDirections: Squeeze the lemons. Stir in the sugar. Add the water and chill.");
  assert.deepEqual([line.course, line.ingredients, line.steps.length], ["Juice", ["6 lemons", "1 cup sugar", "8 cups water"], 3]);
});
test("something that isn't a recipe finds nothing, and nothing breaks", () => {
  for (const text of ["", "   \n\n", "hello what's up", "1.", ":", "Ingredients", "%%%\n((((", "a".repeat(30000), "1 cup ".repeat(4000)]) {
    const found = readPasted(text);
    assert.ok(Array.isArray(found.ingredients) && found.note.length <= 1000);
  }
  assert.deepEqual([readPasted("hello what's up").ingredients, readPasted("hello what's up").steps], [[], []]);
});
