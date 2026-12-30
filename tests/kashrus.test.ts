import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { concern, fitKind, foodsIn, kindsFor, turnedInto } from "../src/features/cookbook/lib/kashrus";

test("a dish is only offered what it can be", () => {
  assert.deepEqual(kindsFor("Challah"), ["pareve"]);
  assert.ok(!kindsFor("Fish").includes("meat") && !kindsFor("Cholent").includes("dairy") && !kindsFor("Cake").includes("meat"));
  assert.deepEqual(kindsFor("Soup"), ["meat", "dairy", "pareve"]);
  assert.deepEqual([fitKind("Fish", "meat"), fitKind("Fish", "dairy"), fitKind("Cholent", "dairy")], ["pareve", "dairy", "pareve"]);
});
test("ingredients are read for the obvious words, and not fooled by the usual ones", () => {
  for (const meat of ["3 lb chicken pieces, bone in", "1 brisket", "2 lb ground beef", "6 short ribs"]) assert.ok(foodsIn([meat]).meat, meat);
  for (const dairy of ["2 tbsp butter", "1 cup milk", "8 oz cream cheese", "1 cup sour cream", "shredded mozzarella"]) assert.ok(foodsIn([dairy]).dairy, dairy);
  for (const fish of ["2 lb salmon", "1 can tuna", "1 loaf gefilte fish"]) assert.ok(foodsIn([fish]).fish, fish);
  for (const none of ["1 cup oat milk", "2 tbsp peanut butter", "1 can coconut milk", "1 butternut squash", "1 tsp cream of tartar", "1 cup pareve cream", "vegan cheese", "2 tbsp butter or oil", "1 tbsp chicken soup powder",
    "1/4 cup duck sauce", "steak seasoning", "3 celery ribs", "2 eggs", "1 can butter beans", "1 lb imitation crab fish", "1 cup nondairy creamer", "6 carrots"]) assert.deepEqual(foodsIn([none]), {}, none);
});
test("the first meat or dairy thing sets a pareve dish, and nothing else is changed", () => {
  assert.deepEqual(turnedInto("Soup", "pareve", ["2 onions"], ["2 onions", "1 chicken"]), { kind: "meat", why: "Chicken makes this a meat dish." });
  assert.equal(turnedInto("Cake", "pareve", [], ["1 cup butter"])?.kind, "dairy");
  assert.equal(turnedInto("Soup", "pareve", ["1 chicken"], ["1 chicken", "2 onions"]), null, "they set it back to pareve on purpose");
  assert.equal(turnedInto("Challah", "pareve", [], ["1 cup butter"]), null);
  assert.equal(turnedInto("Main", "dairy", [], ["1 chicken"]), null);
});
test("what doesn't go together is pointed out", () => {
  const cases = [["Main", "meat", ["1 chicken", "2 tbsp butter"], "Chicken and butter can’t go in one dish."], ["Main", "meat", ["1 chicken", "1 lb salmon"], "Chicken and fish aren’t cooked together."],
    ["Fish", "pareve", ["1 lb ground beef"], "Beef and fish aren’t cooked together."], ["Main", "meat", ["1 lb salmon"], "Salmon can’t go in a meat dish."], ["Challah", "pareve", ["1 cup milk"], "Milk is dairy, so it doesn’t go in challah."],
    ["Soup", "pareve", ["1 chicken"], "Chicken is meat, but this says pareve."], ["Main", "meat", ["1 cup milk"], "Milk is dairy, and this is a meat dish."], ["Fish", "dairy", ["1 can tuna", "4 slices cheddar"], null]] as const;
  for (const [course, kind, ingredients, want] of cases) assert.equal(concern(course, kind, ingredients), want);
  for (const r of SAMPLES) assert.equal(concern(r.course, r.kind, r.ingredients), null, r.title);
});
test("the name counts too, for things that don't go together", () => {
  assert.equal(concern("Soup", "meat", ["6 carrots"], "Meat fish"), "Meat and fish aren’t cooked together.");
  assert.equal(concern("Cholent", "meat", ["1 cup barley"], "Cheese and beef cholent"), "Beef and cheese can’t go in one dish.");
  assert.equal(concern("Soup", "pareve", ["6 carrots"], "Mock chicken soup"), null);
  assert.equal(concern("Main", "pareve", ["2 tuna steaks"], "Seared tuna steak"), null, "a tuna steak is fish");
  assert.equal(concern("Main", "pareve", ["1 cauliflower"], "Cauliflower steaks"), null);
});
