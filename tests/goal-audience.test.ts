import test from "node:test";
import assert from "node:assert/strict";
import { isBundleOfferedTo, isOfferedTo } from "../src/features/goals/lib/goal-audience";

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
