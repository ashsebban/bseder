import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COVER_IDS, IDEAS, labelSize, LETTERING_IDS, LETTERINGS, MAX_NAME, nextCover } from "../src/features/cookbook/content/covers";
import { bookAction, bylineSchema, fits, privateIn, withDishes } from "../src/features/cookbook/lib/books";

test("a private dish fits only in a private cookbook", () => {
  assert.deepEqual([["me", "me"], ["shared", "me"], ["me", "shared"], ["shared", "shared"]].map(([dish, book]) => fits({ seenBy: dish as "me" }, { seenBy: book as "me" })), [true, true, false, true]);
  assert.deepEqual(privateIn([{ id: "a", seenBy: "me" }, { id: "b", seenBy: "shared" }, { id: "c", seenBy: "me" }], ["a", "b"]).map(d => d.id), ["a"]);
});
test("dishes keep their order and are in once", () => {
  assert.deepEqual(withDishes(["a", "b"], ["c", "a"], ["b"]), ["a", "c"]);
  assert.equal(withDishes([], Array.from({ length: 600 }, (_, i) => String(i)), []).length, 500);
});
test("a cookbook needs a name, and nothing unknown gets through", () => {
  const add = { action: "add", name: " Moms Dishes ", cover: "daisies", lettering: "hand", seenBy: "me", recipeIds: [] };
  assert.equal(bookAction.parse(add).action, "add");
  for (const bad of [{ ...add, name: "  " }, { ...add, name: "x".repeat(33) }, { ...add, seenBy: "public" }, { ...add, cover: "../secret" }, { ...add, lettering: "Comic Sans" }, { ...add, action: "steal" }]) assert.equal(bookAction.safeParse(bad).success, false);
});
test("every cover has a picture, and a new book gets one that isn't on the shelf", () => {
  for (const c of COVER_IDS) assert.ok(existsSync(`public/cookbooks/${c}.svg`), c);
  assert.equal(new Set(IDEAS.map(i => i.cover)).size, IDEAS.length);
  assert.equal(nextCover([]), "cherries");
  assert.equal(nextCover(["cherries", "daisies"]), "lemons");
  assert.ok(COVER_IDS.includes(nextCover(COVER_IDS)));
});
test("longer names are written smaller, and every idea fits", () => {
  for (const l of LETTERING_IDS) assert.deepEqual(["Favorites", "Experiments", "Experimental cooking in progress"].map(n => labelSize(n, l)), [...LETTERINGS[l].sizes]);
  assert.ok(IDEAS.every(i => i.name.length <= MAX_NAME));
});
test("the lettering files are there, with their licenses", () => {
  for (const f of ["caveat", "playpen-hebrew", "fredoka", "fredoka-hebrew", "special-elite"]) assert.ok(existsSync(`public/cookbooks/fonts/${f}.woff2`), f);
  for (const f of ["caveat", "playpen-sans-hebrew", "fredoka", "special-elite"]) assert.ok(existsSync(`public/cookbooks/fonts/LICENSE-${f}.txt`), f);
});
test("the name on a published cookbook can't be Beseder's, or a word the app uses", () => {
  for (const name of ["Chana", "R. Cohen", "Yael’s kitchen", "Your bubby", "חנה"]) assert.equal(bylineSchema.safeParse(name).success, true, name);
  for (const name of ["", "  ", "Beseder", "BESEDER team", "Bese-der", "you", " You ", "sample", "x".repeat(41)]) assert.equal(bylineSchema.safeParse(name).success, false, name);
  const publish = { action: "publish", id: "3db0d549-02cf-4e3b-b72f-851c3610c7d0", byline: "Chana", about: "", credits: [] };
  assert.equal(bookAction.safeParse(publish).success, true);
  assert.equal(bookAction.safeParse({ ...publish, about: "x".repeat(201) }).success, false);
  assert.equal(bookAction.safeParse({ action: "report", id: publish.id, why: " " }).success, false);
});
