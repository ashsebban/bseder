import test from "node:test";
import assert from "node:assert/strict";
import { themeTokens, unreadable, type BaseColors } from "../src/features/settings/lib/theme-tokens";

const cherry: BaseColors = ["#E7EAF2", "#FFF8F9", "#EDC3D4", "#DEDCEA", "#3A3650", "#A2B0CB"];
const cherryDark: BaseColors = ["#1A2448", "#2B385A", "#E4B5D0", "#BDA9D0", "#F5EBF1", "#ABC4E4"];

test("six colors make a theme that can be read everywhere", () => {
  assert.deepEqual(unreadable(themeTokens(cherry, false)), []);
  assert.deepEqual(unreadable(themeTokens(cherryDark, true)), []);
});
test("a theme can point one name at another, or give it its own color", () => {
  const plain = themeTokens(cherry, false);
  const changed = themeTokens(cherry, false, { "secondary-button": "primary", primary: "#112233", missed: "#a01010" });
  assert.equal(changed["secondary-button"], plain.primary, "names mean the template's color, whatever order they are in");
  assert.deepEqual([changed.primary, changed["on-primary"], changed.missed], ["#112233", "#FFFFFF", "#A01010"]);
  assert.equal(changed.card, plain.card);
});
test("an override that can't be read is noticed", () => {
  assert.ok(unreadable(themeTokens(cherry, false, { text: "#EEEEEE" })).includes("text on card"));
});
