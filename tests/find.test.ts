import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { BESEDER_BOOKS } from "../src/features/cookbook/content/beseder-books";
import { MAX_NAME } from "../src/features/cookbook/content/covers";
import { bookAction, homesOf, inKitchen, onShelf, type Cookbook } from "../src/features/cookbook/lib/books";
import { choices, EVERYTHING, narrow, picksIn, search, type By } from "../src/features/cookbook/lib/find";

const by = (picked: Partial<By>): By => ({ ...EVERYTHING, ...picked }), first = (words: string) => search(SAMPLES, words)[0]?.title;
test("narrowing down: meat, then mains, then chicken, in any order", () => {
  const meat = narrow(SAMPLES, by({ kind: "meat" })), mains = narrow(SAMPLES, by({ kind: "meat", section: "mains" })), chicken = narrow(SAMPLES, by({ kind: "meat", section: "mains", group: "Chicken" }));
  assert.ok(meat.length > mains.length && mains.length > chicken.length && chicken.length > 3);
  assert.ok(chicken.every(r => r.kind === "meat" && /chicken/i.test(r.title)));
  assert.deepEqual(narrow(SAMPLES, by({ section: "mains", group: "Chicken" })), chicken, "chicken is meat either way");
  assert.deepEqual(narrow(SAMPLES, by({ kind: "dairy", section: "challah" })), []);
});
test("only what there is can be picked next", () => {
  const dairy = choices(SAMPLES, by({ kind: "dairy", section: "mains", group: "Chicken" }));
  assert.equal(dairy.by.group, null, "there is no dairy chicken, so it is all the dairy mains");
  assert.ok(dairy.groups.some(g => g.name === "Pizza") && !dairy.groups.some(g => g.name === "Beef"));
  assert.equal(choices(SAMPLES, by({ kind: "dairy" })).sections.some(s => s.id === "challah"), false);
  assert.deepEqual(choices(SAMPLES, by({ section: "soups" })).groups, []);
});
test("search knows other names, a missed letter, and what sort of dish it is", () => {
  assert.equal(first("schnitzle"), "Crispy Chicken Schnitzel");
  assert.equal(first("kugle"), "Crispy Potato Kugel");
  assert.equal(first("chalah"), "Classic Challah");
  assert.equal(first("egg"), "Shakshuka", "not eggplant");
  assert.ok(search(SAMPLES, "eggpl").some(r => r.title === "Eggplant Parmesan"), "while they are still typing");
  assert.equal(first("bubbys"), "Bubby's Marble Cake");
  assert.ok(search(SAMPLES, "milchig pasta").length >= 3 && search(SAMPLES, "milchig pasta").every(r => r.kind === "dairy"));
  assert.ok(search(SAMPLES, "fleishig mains").every(r => r.kind === "meat"));
  assert.ok(search(SAMPLES, "jalapeno").some(r => r.title === "Chunky Guacamole"));
  assert.equal(search(SAMPLES, "ice").some(r => /pilaf|Rice with/.test(r.title)), false, "rice isn't ice");
  assert.deepEqual(search(SAMPLES, "xylophone"), []);
  assert.equal(search(SAMPLES, "  ").length, SAMPLES.length);
});
test("a kitchen has what they wrote, starred, or put in a cookbook of theirs", () => {
  const dish = (id: string, from: string, starred = false) => ({ id, from, starred, far: from === "sample" });
  const all = [dish("own", "you"), dish("added", "sample"), dish("wife", "Rivky"), dish("starred", "sample", true), dish("inBook", "sample"), dish("inHers", "sample"), dish("other", "sample")];
  assert.deepEqual(inKitchen(all, [{ from: "you", recipeIds: ["inBook"], kept: false }, { from: "Rivky", recipeIds: ["inHers"], kept: false }, { from: "sample", recipeIds: ["added"], kept: true }, { from: "sample", recipeIds: ["other"], kept: false }]).map(r => r.id), ["own", "added", "wife", "starred", "inBook"]);
  assert.deepEqual([onShelf({ kept: false }), onShelf({ far: true, kept: false }), onShelf({ far: true, kept: true })], [true, false, true]);
});
const beseders: Cookbook[] = BESEDER_BOOKS.map(b => ({ ...b, from: "sample", seenBy: "shared", kept: false, adds: 0 }));
test("every one of Beseder's dishes comes from a cookbook, and every dish in one is there", () => {
  const homes = homesOf(beseders, SAMPLES), ids = new Set(SAMPLES.map(r => r.id));
  assert.deepEqual(SAMPLES.filter(r => !homes.has(r.id)).map(r => r.title), []);
  assert.deepEqual(beseders.flatMap(b => b.recipeIds).filter(id => !ids.has(id)), []);
  for (const b of beseders) { assert.equal(new Set(b.recipeIds).size, b.recipeIds.length, b.name); assert.ok(b.name.length <= MAX_NAME); assert.equal(bookAction.safeParse({ action: "keep", id: b.id, on: true }).success, true); }
  assert.equal(new Set(beseders.map(b => b.cover)).size, beseders.length);
  // Milchig night has no meat in it.
  assert.deepEqual(narrow(SAMPLES, by({ kind: "meat", whose: "beseder-milchig-night" }), beseders), []);
  // Someone's own dish isn't from the cookbook of someone else who put it in theirs.
  const own: Cookbook = { ...beseders[0]!, id: "x", from: "you", recipeIds: ["sample-hummus", "mine"] };
  assert.deepEqual([...homesOf([own], [{ id: "sample-hummus", from: "sample" }, { id: "mine", from: "you" }]).keys()], ["mine"]);
});
test("by time, by cookbook, and only their own", () => {
  assert.ok(narrow(SAMPLES, by({ time: 30 })).every(r => r.minutes! <= 30));
  const soups = narrow(SAMPLES, by({ whose: "beseder-soup-pot" }), beseders);
  assert.equal(soups.length, beseders.find(b => b.id === "beseder-soup-pot")!.recipeIds.length);
  assert.deepEqual(narrow(SAMPLES, by({ whose: "gone" }), beseders), [], "a cookbook that isn't there has nothing in it");
  assert.equal(choices(SAMPLES, by({ whose: "gone" }), beseders).by.whose, null, "and counts as not picked");
  const all = [{ ...SAMPLES[0]!, id: "a", from: "you" }, { ...SAMPLES[1]!, starred: true }];
  assert.deepEqual([narrow(all, by({ whose: "mine" })).map(r => r.id), narrow(all, by({ whose: "starred" })).length], [["a"], 1]);
  assert.deepEqual(choices(SAMPLES, by({ section: "challah" })).kinds, ["pareve"]);
  assert.equal(picksIn(by({ kind: "meat", time: 30, sort: "name" })), 2);
});
