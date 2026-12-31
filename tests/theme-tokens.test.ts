import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { catalogThemes } from "../src/features/settings/content/themes";
import { blendShades, contrast, cssColors, strength, themeTokens, unreadable, type BaseColors } from "../src/features/settings/lib/theme-tokens";
import { build, slug } from "../src/themes/define";
import { FINISHES, LAYOUTS, onMenu, plain, type Finishes, type Layout } from "../src/themes/menu";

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
    assert.deepEqual(unreadable(themeTokens(theme[mode], mode === "dark", theme.change?.[mode], theme.know?.[mode], theme.behind?.[mode]), theme.behind?.[mode]), [], `${theme.name}, ${mode}`);
});
test("soft backgrounds keep their color instead of turning gray", () => {
  const spread = (color: string) => { const c = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
  const light = themeTokens(["#EAEFD8", "#FCFDF6", "#7B3FB0", "#B9D067", "#3E2650", "#B9D067"], false); // grapes and olives
  assert.ok(spread(light["highlight-1-soft"]) > 25, `purple became ${light["highlight-1-soft"]}`);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(light["highlight-2-soft"].slice(i, i + 2), 16)) as [number, number, number];
  assert.ok(g > r && g > b, "the second highlight is olive, not a second purple");
});
test("the colors shown before the theme is known are Default Blue's", () => {
  const css = readFileSync("app/globals.css", "utf8"), blue = catalogThemes[0]!;
  for (const [name, color] of Object.entries(cssColors(themeTokens(blue.light, false, blue.change?.light, blue.know?.light), false)))
    assert.ok(css.includes(`  --color-${name}: ${color};`), `Update --color-${name} in app/globals.css to ${color}`);
});
const FOLDERS = readdirSync("src/themes", { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
test("a theme's colors live in its form, not in its style file", () => {
  const styles = [...readdirSync("app").map(f => `app/${f}`), ...FOLDERS.map(f => `src/themes/${f}/theme.css`)].filter(f => f.endsWith(".css") && existsSync(f));
  for (const file of styles)
    for (const [, selector, body] of readFileSync(file, "utf8").matchAll(/([^{}]+)\{([^{}]*)\}/g))
      assert.ok(!(selector!.includes("data-theme=") && /--color-[a-z0-9-]+\s*:/.test(body!)), `${file}: ${selector!.trim().slice(0, 80)}`);
});

// Pictures of real things keep their own colors: notes paper, a flame, the sky.
const PICTURES = /day-scratchpad|zmanim|beseder-logo/;
test("Goals, Calendar, Settings, Shuls, Mikvahs, Shabbos, Admin and the shared buttons only use named colors", () => {
  const files = ["src/features/goals", "src/features/calendar", "src/features/planner", "src/features/settings", "src/features/shuls", "src/features/mikvahs", "src/features/shabbos", "src/features/shopping", "src/features/admin", "src/components/ui"]
    .flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).map(f => `${dir}/${f}`)).filter(f => f.endsWith(".tsx") && !PICTURES.test(f));
  assert.ok(files.length > 40);
  const fixed = /\b(?:bg|text|border|ring|divide|from|via|to|fill|stroke|decoration|placeholder)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+|white|black)\b/;
  for (const file of files) readFileSync(file, "utf8").split("\n").forEach((line, i) =>
    assert.doesNotMatch(line, fixed, `${file}:${i + 1} has a fixed color. Use a name from docs/DESIGN.md, such as bg-surface or text-warning`));
});
test("dark mode only recolors classes the app still uses", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const patches = css.slice(css.indexOf("/* Dark appearance compatibility"), css.indexOf("/* Coordinated decorative accents"));
  const used = new Set(["src", "app"].flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).filter(f => /\.tsx?$/.test(f)).map(f => `${dir}/${f}`))
    .flatMap(file => readFileSync(file, "utf8").split(/[\s"'`{}<>;]+/)));
  const classes = [...patches.replace(/\{[^}]*\}/g, "").matchAll(/\.((?:[\w-]|\\.)+)/g)].map(m => m[1]!.replace(/\\(.)/g, "$1"));
  assert.ok(classes.length > 0 || !patches.includes("{"));
  assert.deepEqual(classes.filter(name => !used.has(name)), [], "Delete these from app/globals.css. New code uses the names in docs/DESIGN.md, which need no patch");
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
// Jerusalem's first fire was 0.22 and tiring to look at. A theme that is meant to be loud goes here, with the reason.
const LOUD: string[] = [], CALM = 0.16;
test("a theme's second color is calm enough to look at all day", () => {
  assert.ok(strength("#FF4B14") > CALM, "that fire would be noticed");
  for (const theme of catalogThemes) for (const mode of ["light", "dark"] as const) {
    if (!theme.know || LOUD.includes(theme.name)) continue;
    const touches = theme.touches?.[mode];
    for (const color of [theme.know[mode], ...(`${touches?.["--second-stops"] ?? ""}${touches?.["--missed-fill"] ?? ""}`.match(/#[0-9a-f]{6}/gi) ?? [])])
      assert.ok(strength(color) <= CALM, `${theme.name}, ${mode}: ${color} is too strong (${strength(color).toFixed(2)}). Soften it, or add the theme to LOUD`);
  }
});
test("every theme folder is complete and in the list", () => {
  const styles = readFileSync("src/themes/themes.css", "utf8");
  for (const folder of FOLDERS) {
    const theme = catalogThemes.find(t => slug(t.name) === folder);
    assert.ok(theme, `Add src/themes/${folder} to content/themes.ts, and name the folder after the theme`);
    // The four plain themes are one color on purpose: nothing extra, and no art.
    const plain = theme.name.startsWith("Default ");
    assert.equal(Boolean(theme.know), !plain, plain ? `${folder} should stay one color` : `${folder} needs a second color`);
    if (plain) assert.ok(!theme.art && !theme.touches?.light["--page-glow"], `${folder} should stay plain`);
    const css = `src/themes/${folder}/theme.css`;
    assert.equal(styles.includes(`./${folder}/theme.css`), existsSync(css), `src/themes/themes.css should list ${folder}/theme.css only if that file exists`);
    for (const [, picture] of `${theme.touches?.light["--counter"] ?? ""}${existsSync(css) ? readFileSync(css, "utf8") : ""}`.matchAll(/url\("(\/themes\/[^"?]+)/g))
      assert.ok(existsSync(`public${picture}`), `${folder} uses public${picture}, which is missing`);
  }
});
test("a warm second color doesn't turn a night theme brown", () => {
  const t = themeTokens(["#0B1030", "#161E4A", "#F5BF4A", "#FF6D1A", "#FFFFFF", "#FF6D1A"], true, {}, "#FF6D1A");
  for (const name of ["highlight-1-soft", "highlight-2-soft", "holiday", "warning-soft"] as const) {
    const [r, , b] = [1, 3, 5].map(i => parseInt(t[name].slice(i, i + 2), 16)) as [number, number, number];
    assert.ok(b > r, `${name} is ${t[name]}, which should be blue like the card`);
  }
});
test("gold doesn't turn mustard when it is darkened to be read by day", () => {
  const t = themeTokens(["#E3ECFF", "#FFFFFF", "#2350CC", "#FFCB47", "#152C6B", "#FFCB47"], false, {}, "#FFCB47");
  const [r, g] = [1, 3].map(i => parseInt(t.progress.slice(i, i + 2), 16)) as [number, number];
  assert.ok(g < r * 0.65, `the progress bar is ${t.progress}, which should be amber`);
});

const TRY = Object.keys(LAYOUTS).map(Number) as Layout[];
test("every palette can be read in every layout, so a theme can switch with one word", () => {
  const bad: string[] = [];
  for (const { form } of catalogThemes) for (const layout of TRY) for (const fill of ["flat", "gradient"] as const) for (const mode of ["light", "dark"] as const) {
    const t = build(form, { layout, fill }), wrong = unreadable(themeTokens(t[mode], mode === "dark", t.change?.[mode], t.know?.[mode], t.behind?.[mode]), t.behind?.[mode]);
    if (wrong.length) bad.push(`${form.name}, layout ${layout}, ${mode}: ${wrong.join("; ")}`);
  }
  assert.deepEqual(bad, []);
});
test("words on a gradient or shiny button can be read at both ends", () => {
  for (const { form } of catalogThemes) for (const layout of TRY) for (const mode of ["light", "dark"] as const) {
    const t = build(form, { layout, button: "gradient" }), ink = themeTokens(t[mode], mode === "dark", t.change?.[mode], t.know?.[mode])["on-primary"];
    for (const [shade] of t.touches![mode]["--main-stops"]!.matchAll(/#\w{6}/g)) assert.ok(contrast(ink, shade) >= 4.4, `${form.name}, layout ${layout}, ${mode}: ${ink} on ${shade}`);
  }
});
test("every finish on the menu has a style, and every style is on the menu", () => {
  const css = readFileSync("src/themes/finishes.css", "utf8"), styled = new Set([...css.matchAll(/\[data-(\w+)="(\w+)"\]/g)].map(m => `${m[1]} ${m[2]}`));
  const menu = Object.entries(FINISHES).flatMap(([part, choices]) => Object.keys(choices).filter(c => c !== plain(part as keyof Finishes)).map(c => `${part} ${c}`));
  assert.deepEqual(menu.filter(m => !styled.has(m)), [], "add these to finishes.css");
  assert.deepEqual([...styled].filter(m => !menu.includes(m)), [], "add these to menu.ts");
  assert.doesNotMatch(css, /data-theme="|#[0-9a-f]{6}/i, "finishes work for any theme, so they name no theme and no color");
});
test("a theme's own style file only draws its picture. Buttons, bars, cards and checkmarks come from the menu", () => {
  const files = [...readdirSync("app").map(f => `app/${f}`), ...readdirSync("src/themes").map(f => `src/themes/${f}`), ...FOLDERS.flatMap(f => readdirSync(`src/themes/${f}`).map(x => `src/themes/${f}/${x}`))].filter(f => f.endsWith(".css") && !f.endsWith("finishes.css"));
  const parts = /\.(theme-active|theme-date-selected|bg-brand|bg-success|bg-progress|bg-surface|theme-bar|theme-progress|theme-week|beseder-add|rounded-)/;
  for (const file of files) for (const [, selector] of readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g))
    if (/data-theme="/.test(selector!)) assert.doesNotMatch(selector!, parts, `${file}: choose a finish in the theme's form instead. If the one you want isn't on the menu, add it to menu.ts and finishes.css`);
});
test("a theme that asks for a picture has it", () => {
  for (const { name, touches } of catalogThemes) for (const mode of ["light", "dark"] as const) for (const [, picture] of JSON.stringify(touches![mode]).matchAll(/\/themes\/([^"\\]+)/g))
    assert.ok(existsSync(`public/themes/${picture}`), `${name} needs public/themes/${picture}`);
});
test("there is one progress bar, so a theme's bar style shows everywhere", () => {
  for (const file of (readdirSync("src", { recursive: true }) as string[]).filter(f => f.endsWith(".tsx") && !f.endsWith("ui/progress-bar.tsx")))
    assert.doesNotMatch(readFileSync(`src/${file}`, "utf8"), /h-full[^"`]*bg-(progress|success)\b[^"`]*"[^>]*width/, `src/${file}: use ProgressBar from components/ui/progress-bar`);
});
test("a design tried in the theme builder only keeps what is still on the menu", () => {
  assert.deepEqual(onMenu({ layout: 4, button: "rind", card: "gone", other: "x" }), { layout: 4, button: "rind" });
  assert.deepEqual(onMenu({ blend: { light: ["#A8E8E9", "#E6D9FA"], dark: ["red", "blue"] } }), { blend: { light: ["#A8E8E9", "#E6D9FA"] } });
  for (const bad of [null, "x", {}, { layout: 9 }, { button: "toString" }, { layout: "constructor" }]) assert.equal(onMenu(bad), undefined);
});
test("a blend is off unless a theme asks for it, and only Galaxy, Tzfat, Wheat & Barley and three seasons do, by day", () => {
  const on = catalogThemes.flatMap(t => (["light", "dark"] as const).filter(m => t.touches![m]["--page-blend"]).map(m => `${t.name} ${m}`));
  assert.deepEqual(on.sort(), ["Autumn light", "Galaxy light", "Spring light", "Summer light", "Tzfat light", "Wheat & Barley light"]);
  const galaxy = catalogThemes.find(t => t.name === "Galaxy")!;
  assert.deepEqual(galaxy.form.light.blend, ["#A8E8E9", "#E6D9FA", "#F5D6EB"], "the aqua, lavender and pink it had before");
});
test("words right on a blend can be read on every shade of it, whichever theme it is put behind", () => {
  const blends = { light: ["#A8E8E9", "#E6D9FA", "#F5D6EB"], dark: ["#09071D", "#32164F", "#10495B"] } as const;
  for (const { form } of catalogThemes) for (const mode of ["light", "dark"] as const) {
    const t = build(form, { blend: { [mode]: blends[mode] } }), shades = blendShades(blends[mode]);
    assert.deepEqual(unreadable(themeTokens(t[mode], mode === "dark", t.change?.[mode], t.know?.[mode], t.behind?.[mode]), shades), [], `${form.name}, ${mode}`);
    assert.equal(t[mode][1], build(form)[mode][1], "cards stay the color they were");
  }
});
test("two pastels can mix darker than either, and that counts too", () => {
  const shades = blendShades(["#00FFFF", "#FF00FF"]), light = (c: string) => contrast(c, "#000000");
  assert.ok(Math.min(...shades.map(light)) < Math.min(light("#00FFFF"), light("#FF00FF")));
});
test("the theme builder's samples use the app's own styles", () => {
  const css = readFileSync("src/themes/finishes.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector] of css.matchAll(/(?:^|\})\s*([^{}@]*\[data-(?:button|add|shape|bar|size|tick|card|corners|page|fill)[^{}]*)\{/g))
    assert.match(selector!, /\.theme-sample/, `${selector!.trim().slice(0, 90)}: start it with :is(html,.theme-sample), so the builder can show it`);
});

// Nothing here is by accident. A soft square, one flat color and a plain page are what a theme gets unless there is a reason, and the
// reason is written here. See "Decide on purpose" in docs/DESIGN.md.
/** The + has another shape only when the thing itself does. */
const SHAPED: Record<string, string> = {
  "Orchard": "a pomegranate is round", "Vineyard": "a grape is round", "Fig": "a fig is round", "Apple & Honey": "an apple is round",
  "Wheat & Barley": "a kernel is round, and so are its cards", "Choco B'Sakit": "round chocolate in its biscuit", "Winter": "a snowball",
  "Summer": "the sun", "Day & Night": "the sun and the moon", "Galaxy": "a planet", "Precious Metals": "a coin", "Matza": "a round matza",
  "Spring": "a new leaf", "Cherry Blossom Lake": "a blossom", "Tzfat": "an arched door",
};
/** The + is a drawing only when the thing, seen from above, has a middle for it. `add.svg`. */
const DRAWN_PLUS: Record<string, string> = {
  "Kiddush": "a cup, with the + in the wine", "Sababa": "a beach umbrella, with the + at its pole", "Atzei Shittim": "a cut log, with the + in its heart", "Chanukah": "a sufganiyah, with the + in the jelly",
  "Techelet": "tzitzis thread wound around, with the + inside", "Argaman": "a royal cushion", "Tola'at Shani": "a ring of the crimson cord",
  "Parochet": "a ring of cord twisted from the three wools, with the + inside", "Avatiach": "a watermelon cut in half, seeds and all", "Chevron": "a clay bowl of olives", "Tiberias": "a ripple, where a drop fell in", "Limonana": "a glass, with the + between the mint leaves", "Winter": "a snowball, which needs no +",
};
/** A color fades, shines or glows only when there is light in it. Paint, cloth, stone, bread and leaves are flat. */
const LIT: Record<string, string> = {
  "Jerusalem": "gold and fire", "Kiddush": "polished silver", "Parochet": "three dyes that run into each other in one curtain", "Precious Metals": "polished metal", "Choshen": "light in the stones",
  "Shabbos Candles": "silver by day, and candlelight in the dark by night", "Havdalah": "a flame", "Chanukah": "candlelight", "Challah": "light from the kitchen window and the oven, on the page only",
  "Sunrise & Sunset": "the sky", "Day & Night": "the sun and the moon", "Galaxy": "starlight", "Earth & Heaven": "the sky, on the page only", "Tzfat": "mist and high air",
  "Spring": "spring air, on the page only", "Summer": "sun on water, on the page only", "Autumn": "low sun, on the page only", "Winter": "ice", "Wheat & Barley": "sun on a field, and polished grain",
  "Sababa": "sun on sand, on the page only", "Avatiach": "a garden in the sun and under lights, on the page only", "Limonana": "sun through the café, on the page only", "Tiberias": "water",
  "Fig": "the skin of a ripe fig", "Apple & Honey": "light through honey", "Tola'at Shani": "silk",
};
test("a + with its own shape, and a color with light in it, each have a reason", () => {
  const names = (has: (f: (typeof catalogThemes)[number]["form"]) => unknown) => catalogThemes.filter(t => has(t.form)).map(t => t.name).sort();
  assert.deepEqual(names(f => (f.shape ?? "soft") !== "soft"), Object.keys(SHAPED).sort());
  assert.deepEqual(names(f => f.add === "picture"), Object.keys(DRAWN_PLUS).sort());
  assert.deepEqual(names(f => f.button === "gradient" || f.button === "shine" || f.fill === "gradient" || ["blend", "shine", "glow"].includes(f.bar ?? "") || f.page === "glow" || f.light.blend || f.dark.blend), Object.keys(LIT).sort());
});
/** Two drawings take turns only when the theme is about more than one thing. One is almost always enough. */
const PAIRS: Record<string, string> = {
  "Apple & Honey": "it is in the name", "Wheat & Barley": "it is in the name", "Day & Night": "the sun by day and the moon by night", "Orchard": "pomegranates and dates", "Vineyard": "grapes and olives",
  "Winter": "snowflakes and snowmen, as Asher chose", "Choshen": "every stone is a different color", "Tulip Fields": "one flower, in the two colors of its rows", "Arba Minim": "a theme about more than one thing: esrog and lulav",
};
test("two drawings take turns only when the theme is about more than one thing", () => {
  assert.deepEqual(catalogThemes.filter(t => t.form.tick === "both" || t.form.tick === "daynight").map(t => t.name).sort(), Object.keys(PAIRS).sort());
});
test("a theme that got a new name is still found by its old one", () => {
  const list = readFileSync("src/features/settings/components/appearance-editor.tsx", "utf8").match(/const legacy[^{]*\{([^}]*)\}/)![1]!, now = new Set(catalogThemes.map(t => t.name));
  const names = [...list.matchAll(/(?:"([^"]+)"|([\w]+))\s*:\s*"([^"]+)"/g)].map(m => [m[1] ?? m[2]!, m[3]!.replace("\\", "")] as const);
  assert.ok(names.some(([was]) => was === "Sukkos"));
  for (const [was, is] of names) assert.ok(now.has(is) && !now.has(was), `${was} leads to ${is}, which ${now.has(is) ? "is fine, but it is a theme itself" : "is not a theme"}`);
});
test("metal is the only thing that shines on a button, and Sunrise & Sunset, whose buttons are the sky", () => {
  assert.deepEqual(catalogThemes.filter(t => t.form.button === "shine").map(t => t.name).sort(), ["Kiddush", "Precious Metals", "Shabbos Candles", "Sunrise & Sunset"]);
});
