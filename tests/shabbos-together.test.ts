import test from "node:test";
import assert from "node:assert/strict";
import { doing, readHere, writeHere } from "../src/features/shabbos/lib/people";
import { setHere, whereIs } from "../src/features/shabbos/server/presence";

test("where someone is can be read back, and nothing else gets through", () => {
  for (const here of [{ place: "night-0", editing: true }, { place: "todo", editing: false }]) assert.deepEqual(readHere(writeHere(here)), here);
  for (const bad of [null, "", "!", "<b>", "night-0!!", "a".repeat(30)]) assert.equal(readHere(bad), null, String(bad));
  assert.equal(doing({ place: "night-0", editing: true }, id => id === "night-0" ? "Friday night" : undefined), "Editing Friday night");
  assert.equal(doing({ place: "shopping", editing: true }), "Editing the shopping list");
  assert.equal(doing({ place: "todo", editing: false }), "Here now");
});
test("someone is here until they leave or go quiet, and only on their own plan", () => {
  const at = 1_000_000, here = { place: "todo", editing: false };
  setHere("plan", "sara", here, at);
  assert.deepEqual(whereIs("plan", "sara", at + 10_000), here);
  assert.equal(whereIs("other", "sara", at), null);
  assert.equal(whereIs("plan", "sara", at + 21_000), null);
  setHere("plan", "sara", here, at);
  setHere("plan", "sara", null, at);
  assert.equal(whereIs("plan", "sara", at), null);
});
