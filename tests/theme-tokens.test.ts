import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { catalogThemes } from "../src/features/settings/content/themes";
import { contrast, cssColors, themeTokens, unreadable, type BaseColors } from "../src/features/settings/lib/theme-tokens";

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
test("every theme can be read, in light and dark", () => {
  for (const theme of catalogThemes) for (const mode of ["light", "dark"] as const)
    assert.deepEqual(unreadable(themeTokens(theme[mode], mode === "dark", theme.change?.[mode], theme.know?.[mode])), [], `${theme.name}, ${mode}`);
});
test("soft backgrounds keep their color instead of turning gray", () => {
  const spread = (color: string) => { const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
  const grapes = catalogThemes.find(t => t.name === "Vineyard")!, light = themeTokens(grapes.light, false);
  assert.ok(spread(light["highlight-1-soft"]) > 25, `purple became ${light["highlight-1-soft"]}`);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(light["highlight-2-soft"].slice(i, i + 2), 16)) as [number, number, number];
  assert.ok(g > r && g > b, "the second highlight is olive, not a second purple");
});
test("the colors shown before the theme is known are Default Blue's", () => {
  const css = readFileSync("app/globals.css", "utf8"), blue = catalogThemes[0]!;
  for (const [name, color] of Object.entries(cssColors(themeTokens(blue.light, false, blue.change?.light, blue.know?.light), false)))
    assert.ok(css.includes(`  --color-${name}: ${color};`), `Update --color-${name} in app/globals.css to ${color}`);
});
test("a theme's colors live in content/themes.ts, not in its style file", () => {
  for (const file of readdirSync("app").filter(f => f.endsWith(".css")))
    for (const [, selector, body] of readFileSync(`app/${file}`, "utf8").matchAll(/([^{}]+)\{([^{}]*)\}/g))
      assert.ok(!(selector!.includes("data-theme=") && /--color-[a-z0-9-]+\s*:/.test(body!)), `${file}: ${selector!.trim().slice(0, 80)}`);
});

// Pictures of real things keep their own colors: notes paper, a flame, the sky.
const PICTURES = /day-scratchpad|zmanim|beseder-logo/;
test("Goals, Calendar and the shared buttons only use named colors", () => {
  const files = ["src/features/goals", "src/features/calendar", "src/features/planner", "src/components/ui"]
    .flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).map(f => `${dir}/${f}`)).filter(f => f.endsWith(".tsx") && !PICTURES.test(f));
  assert.ok(files.length > 40);
  const fixed = /\b(?:bg|text|border|ring|divide|from|via|to|fill|stroke|decoration|placeholder)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+|white|black)\b/;
  for (const file of files) readFileSync(file, "utf8").split("\n").forEach((line, i) =>
    assert.doesNotMatch(line, fixed, `${file}:${i + 1} has a fixed color. Use a name from docs/DESIGN.md, such as bg-surface or text-warning`));
});
test("a theme's second color is for things you know, and its main color for things you do", () => {
  const fig = catalogThemes.find(t => t.name === "Fig")!;
  for (const mode of ["light", "dark"] as const) {
    const t = themeTokens(fig[mode], mode === "dark", fig.change?.[mode], fig.know![mode]);
    assert.equal(t.nav, fig.know![mode], "the menu shows the second color exactly as picked");
    assert.deepEqual([t.primary, t.selected], [fig[mode][2], fig[mode][2]]);
    assert.equal(t.progress, t["success-solid"], "progress and done are the same color");
    assert.ok(contrast(t.progress, t["progress-track"]) >= 2.4, "a progress bar can be seen on its track");
  }
});
