import test from "node:test";
import assert from "node:assert/strict";
import { BAR_SIZE, defaultOrder, movePage, NAV_PAGES, readOrder, switchPages } from "../src/lib/nav-tabs";

const usual = defaultOrder("male");
test("everyone starts with four pages and More: Mikvahs for women, Shuls for men", () => {
  assert.equal(BAR_SIZE, 4);
  assert.deepEqual(defaultOrder("female").slice(0, 4), ["calendar", "goals", "mikvahs", "shabbos"]);
  assert.deepEqual(usual.slice(0, 4), ["calendar", "goals", "shuls", "shabbos"]);
  assert.deepEqual(defaultOrder("unspecified"), usual);
});
test("every page is in the menu or under More", () => {
  for (const gender of ["female", "male"]) assert.deepEqual([...defaultOrder(gender)].sort(), Object.keys(NAV_PAGES).sort());
});
test("a menu saved before More keeps its order, and loses no page", () => {
  assert.deepEqual(readOrder('["shabbos","goals","mikvahs","shuls"]', usual), ["shabbos", "goals", "mikvahs", "shuls", "calendar", "people", "shopping", "chavrusas", "cookbook"]);
  assert.deepEqual(readOrder('["goals","calendar","shuls","shabbos","cookbook"]', usual), ["goals", "calendar", "shuls", "shabbos", "cookbook", "people", "shopping", "chavrusas", "mikvahs"], "the fifth is first under More");
  assert.deepEqual(readOrder('["goals","calendar","gone","shabbos","shuls"]', usual)!.slice(0, 4), ["goals", "calendar", "shabbos", "shuls"], "a page that no longer exists is left out");
});
test("a saved menu that makes no sense is ignored", () => {
  for (const bad of [null, "", "{", "[]", "{}", '["calendar","calendar","goals","shuls"]', '["calendar"]']) assert.equal(readOrder(bad, usual), null);
});
test("dragging slides the others over, and tapping two switches them", () => {
  assert.deepEqual(movePage(usual, "shopping", "calendar").slice(0, 5), ["shopping", "calendar", "goals", "shuls", "shabbos"], "the fourth goes to More");
  assert.deepEqual(movePage(usual, "calendar", "shuls").slice(0, 4), ["goals", "shuls", "calendar", "shabbos"]);
  assert.deepEqual(switchPages(usual, "people", "goals").slice(0, 5), ["calendar", "people", "shuls", "shabbos", "goals"]);
  assert.deepEqual(movePage(usual, "goals", "goals"), usual);
});
