import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { askClaude, describe } from "../src/features/admin/lib/ask-claude";
import { mainHues, setsFromPicture } from "../src/features/admin/lib/picture-colors";
import { catalogThemes } from "../src/features/settings/content/themes";
import { contrast, themeTokens, unreadable } from "../src/features/settings/lib/theme-tokens";
import { build, slug } from "../src/themes/define";
import { onMenu } from "../src/themes/menu";

const fig = catalogThemes.find(t => t.name === "Fig")!.form;
const many = (color: string, times: number) => Array.from({ length: times }, () => color);
/** Pictures of all kinds: a bright one, one of golds, one of a single color, a pale one. */
const PICTURES = [[...many("#2E7D46", 50), ...many("#C93349", 40), ...many("#F5C542", 20), ...many("#7DB8F0", 30)], [...many("#C8963E", 50), ...many("#8A5A2B", 50), ...many("#F3DFA8", 50)], many("#1B4FC8", 90), [...many("#F7D6E0", 80), ...many("#DCEBD5", 40)]];

test("a picture gives three different sets, and grays don't count", () => {
  assert.deepEqual(setsFromPicture([...many("#808080", 50), ...many("#FFFFFF", 50), ...many("#050505", 50)], "#FFFFFF", false), []);
  assert.equal(mainHues([...many("#C93349", 40), ...many("#2E7D46", 30), ...many("#888888", 900)]).length, 2);
  for (const pixels of PICTURES) for (const dark of [false, true]) assert.equal(new Set(setsFromPicture(pixels, dark ? "#2A2140" : "#FFFFFF", dark).map(s => s.main + s.second)).size, 3);
});
test("words can be read, and buttons seen, with the colors of any picture in any theme", () => {
  for (const { form } of catalogThemes) for (const mode of ["light", "dark"] as const) for (const pixels of PICTURES) for (const pair of setsFromPicture(pixels, form[mode].card, mode === "dark")) {
    const t = build(form, { colors: { [mode]: pair } }), where = `${form.name}, ${mode}, ${pair.main} and ${pair.second}`;
    assert.deepEqual(unreadable(themeTokens(t[mode], mode === "dark", t.change?.[mode], t.know?.[mode], t.behind?.[mode]), []), [], where);
    assert.ok(contrast(pair.main, form[mode].card) >= 2.9, where);
  }
});
test("other colors change only the mode they are for, and never the page or the cards", () => {
  const own = build(fig), t = build(fig, { colors: { dark: { main: "#8FD0A8", second: "#F2C6D8" } } });
  assert.deepEqual(t.light, own.light); assert.deepEqual(t.touches!.light, own.touches!.light);
  assert.equal(t.dark[2], "#8FD0A8"); assert.deepEqual([t.dark[0], t.dark[1]], [own.dark[0], own.dark[1]]);
});
test("saved colors that aren't colors are dropped", () => {
  assert.deepEqual(onMenu({ colors: { light: { main: "#8FD0A8" }, dark: { main: "red" } } }), { colors: { light: { main: "#8FD0A8" } } });
  for (const colors of [null, "x", {}, { light: null }, { light: { main: "#8FD0A8", second: "url(x)" } }]) assert.equal(onMenu({ colors }), undefined);
});
test("a request to Claude says which theme, day or night, what was changed and which files", () => {
  const tryOut = { card: "edge", colors: { dark: { main: "#8FD0A8", second: "#F2C6D8" } } } as const;
  const text = askClaude({ form: fig, tryOut, dark: true, wants: ["tick", "picture"], words: "  Make it cozy  ", art: ["https://example.com/themes/fig/night.svg?v=2"] });
  for (const part of ["Fig, looking at it by night", "- Make it cozy\n", 'card: "edge"', 'dark main: "#8FD0A8", second: "#F2C6D8"', "src/themes/fig/theme.ts", "public/themes/fig/tick.svg", "- public/themes/fig/night.svg (the header picture)", "ask before you merge"]) assert.ok(text.includes(part), `${part}\n\n${text}`);
  assert.ok(!text.includes("bar-light.svg"), "only the files for what was asked");
  assert.match(askClaude({ form: fig, tryOut: {}, dark: false, wants: ["bar"], words: "", art: [] }), /haven't changed anything/);
  assert.ok(describe(fig, {}).startsWith("Fig: layout: "));
});
test("a theme has the drawings it says it has", () => {
  for (const { form } of catalogThemes) for (const [says, files] of [[form.counter, ["counter", "tick", "page"]], [form.pair, ["tick-2", "page-2", "page-both"]], [form.plus, ["add"]], [form.ownBar, ["bar-light", "bar-dark"]], [form.tip, ["tip"]]] as const) if (says)
    for (const file of files) assert.ok(existsSync(`public/themes/${slug(form.name)}/${file}.svg`), `${form.name} needs ${file}.svg. scripts/themes/pictures.mjs makes tick.svg and page.svg from counter.svg`);
});
test("each theme's files are in its folder", () => { for (const { name } of catalogThemes) assert.ok(existsSync(`src/themes/${slug(name)}/theme.ts`), name); });
