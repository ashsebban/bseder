import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COVER_IDS, IDEAS, nextCover } from "../src/features/cookbook/content/covers";
import { bookAction, fits, privateIn, withDishes } from "../src/features/cookbook/lib/books";

test("a private dish fits only in a private cookbook", () => {
  assert.deepEqual([["me", "me"], ["shared", "me"], ["me", "shared"], ["shared", "shared"]].map(([dish, book]) => fits({ seenBy: dish as "me" }, { seenBy: book as "me" })), [true, true, false, true]);
  assert.deepEqual(privateIn([{ id: "a", seenBy: "me" }, { id: "b", seenBy: "shared" }, { id: "c", seenBy: "me" }], ["a", "b"]).map(d => d.id), ["a"]);
});
test("dishes keep their order and are in once", () => {
  assert.deepEqual(withDishes(["a", "b"], ["c", "a"], ["b"]), ["a", "c"]);
  assert.equal(withDishes([], Array.from({ length: 400 }, (_, i) => String(i)), []).length, 300);
});
test("a cookbook needs a name, and nothing unknown gets through", () => {
  const add = { action: "add", name: " Moms Dishes ", cover: "daisies", seenBy: "me", recipeIds: [] };
  assert.equal(bookAction.parse(add).action, "add");
  for (const bad of [{ ...add, name: "  " }, { ...add, name: "x".repeat(41) }, { ...add, seenBy: "public" }, { ...add, cover: "../secret" }, { ...add, action: "steal" }]) assert.equal(bookAction.safeParse(bad).success, false);
});
test("every cover has a picture, and a new book gets one that isn't on the shelf", () => {
  for (const c of COVER_IDS) assert.ok(existsSync(`public/cookbooks/${c}.svg`), c);
  assert.equal(new Set(IDEAS.map(i => i.cover)).size, IDEAS.length);
  assert.equal(nextCover([]), "cherries");
  assert.equal(nextCover(["cherries", "daisies"]), "lemons");
  assert.ok(COVER_IDS.includes(nextCover(COVER_IDS)));
});
