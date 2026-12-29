import test from "node:test";
import assert from "node:assert/strict";
import { BAR_SIZE, defaultTabs, dropTab, NAV_PAGES, pagesNotIn, placeTab, readTabs } from "../src/lib/nav-tabs";

test("everyone starts with five pages: Mikvahs for women, Shuls for men", () => {
  assert.deepEqual(defaultTabs("female"), ["calendar", "goals", "mikvahs", "shabbos", "shopping"]);
  assert.deepEqual(defaultTabs("male"), ["calendar", "goals", "shuls", "shabbos", "shopping"]);
  assert.deepEqual(defaultTabs("unspecified"), defaultTabs("male"));
});
test("picking a page that is already there swaps the two", () => {
  const tabs = defaultTabs("male");
  assert.deepEqual(placeTab(tabs, 0, "shabbos"), ["shabbos", "goals", "shuls", "calendar", "shopping"]);
  assert.deepEqual(placeTab(tabs, 2, "mikvahs"), ["calendar", "goals", "mikvahs", "shabbos", "shopping"]);
  assert.deepEqual(placeTab(tabs, 1, "goals"), tabs);
});
test("a page left out of the bar is always somewhere else", () => {
  for (const gender of ["female", "male"]) {
    const tabs = defaultTabs(gender);
    assert.deepEqual([...tabs, ...pagesNotIn(tabs)].sort(), Object.keys(NAV_PAGES).sort());
    assert.equal(tabs.length, BAR_SIZE);
  }
});
test("a saved menu that makes no sense is ignored", () => {
  for (const bad of [null, "", "{", "[]", '["calendar","calendar","goals","shuls"]', '["calendar","goals","shuls","gone"]', '["calendar"]']) assert.equal(readTabs(bad), null);
  assert.deepEqual(readTabs('["shabbos","goals","mikvahs","shuls"]'), ["shabbos", "goals", "mikvahs", "shuls", "shopping"], "a menu chosen before Shopping keeps its order");
});
test("dropping a page moves it in the bar, or trades with one outside", () => {
  const tabs = defaultTabs("male");
  assert.deepEqual(dropTab(tabs, "calendar", "shuls"), ["goals", "shuls", "calendar", "shabbos", "shopping"]);
  assert.deepEqual(dropTab(tabs, "shopping", "calendar"), ["shopping", "calendar", "goals", "shuls", "shabbos"]);
  assert.deepEqual(dropTab(tabs, "mikvahs", "goals"), ["calendar", "mikvahs", "shuls", "shabbos", "shopping"]);
  assert.deepEqual(dropTab(tabs, "goals", "mikvahs"), ["calendar", "mikvahs", "shuls", "shabbos", "shopping"]);
  assert.deepEqual(dropTab(tabs, "goals", "goals"), tabs);
});
