import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLES } from "../src/features/cookbook/content/samples";
import { inKitchen } from "../src/features/cookbook/lib/books";
import { choices, EVERYTHING, narrow, search, type By } from "../src/features/cookbook/lib/find";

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
  const dish = (id: string, from: string, starred = false) => ({ id, from, starred });
  const all = [dish("own", "you"), dish("wife", "Rivky"), dish("starred", "sample", true), dish("inBook", "sample"), dish("inHers", "sample"), dish("other", "sample")];
  assert.deepEqual(inKitchen(all, [{ from: "you", recipeIds: ["inBook"] }, { from: "Rivky", recipeIds: ["inHers"] }]).map(r => r.id), ["own", "wife", "starred", "inBook"]);
});
