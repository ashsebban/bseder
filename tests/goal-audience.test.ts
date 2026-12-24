import test from "node:test";
import assert from "node:assert/strict";
import { isBundleOfferedTo, isBundleSuggestedTo, isOfferedTo, orderCategoriesFor, orderGoalsFor } from "../src/features/goals/lib/goal-audience";

const TEFILLIN = "__pack_tefillin__", SHACHARIS = "__pack_shacharis__";
test("women are not offered Tefillin, or a bundle that would add it", () => {
  assert.equal(isOfferedTo(TEFILLIN, "female"), false);
  assert.equal(isOfferedTo(SHACHARIS, "female"), true);
  assert.equal(isBundleOfferedTo({ goalIds: [TEFILLIN, SHACHARIS] }, "female"), false);
  assert.equal(isBundleOfferedTo({ goalIds: [SHACHARIS] }, "female"), true);
});
test("men and accounts that have not chosen are offered everything", () => {
  for (const gender of ["male", "unspecified"] as const) assert.equal(isBundleOfferedTo({ goalIds: [TEFILLIN, SHACHARIS] }, gender), true);
});
test("women see Shabbos first, with nothing left out; men's order does not change", () => {
  const goals = [{ id: SHACHARIS, category: "Tefila" }, { id: "__pre_tehillim__", category: "Learning" }, { id: "__pre_havdalah__", category: "Shabbos" }, { id: "__pre_candles__", category: "Shabbos" }];
  assert.deepEqual(orderGoalsFor(goals, "female").map(g => g.id), ["__pre_candles__", "__pre_tehillim__", "__pre_havdalah__", SHACHARIS]);
  assert.deepEqual(orderGoalsFor(goals, "male"), goals);
  assert.deepEqual(orderCategoriesFor(["Tefila", "Learning", "Shabbos"], "female"), ["Shabbos", "Tefila", "Learning"]);
  assert.deepEqual(orderCategoriesFor(["Tefila", "Learning", "Shabbos"], "unspecified"), ["Tefila", "Learning", "Shabbos"]);
});
test("Full Davening is not suggested to women, but its goals are still offered", () => {
  const pack = { id: "bundle_full_davening", goalIds: [SHACHARIS] };
  assert.equal(isBundleSuggestedTo(pack, "female"), false);
  assert.equal(isBundleSuggestedTo(pack, "male"), true);
  assert.equal(isOfferedTo(SHACHARIS, "female"), true);
});
