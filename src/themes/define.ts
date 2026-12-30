// The form every theme fills in: a palette, a layout and finishes. Layouts and finishes come from menu.ts. A theme is
// `src/themes/<name>/theme.ts`, its pictures in `public/themes/<name>/`, and `theme.css` beside the form only to draw its header.
// See "Adding a theme" in docs/DESIGN.md.
import { blendShades, contrast, onto, shift, strong, isWarm, themeTokens, tinted, type BaseColors, type Overrides } from "../features/settings/lib/theme-tokens";
import { PARTS, plain, type Finishes, type Layout, type TryOut } from "./menu";

export type Color = `#${string}`;
type Shades = [Color, Color, Color];
/** Two or three colors. */
export type Blend = readonly [Color, Color] | readonly [Color, Color, Color];
/** The colors for day, or for night. */
export type Palette = {
  page: Color; card: Color; text: Color;
  /** The theme's main color. */
  main: Color;
  /** Its second color. Pick it by hand and look at it. Only the four plain themes have none. */
  second?: Color;
  /** A third color for small tags. */
  extra?: Color;
  /** Light from the header picture, for `page: "glow"`. */
  glow?: Color;
  /** Two or three colors that fade into each other behind the whole page, in place of one page color. Cards stay solid. */
  blend?: Blend;
  /** Three shades across a gradient or a shine. Worked out from the color when left out. */
  mainShades?: Shades; secondShades?: Shades;
  /** The second color where it is thin: words such as times, and bars and checkmarks. Worked out when left out. A pale color
   *  disappears on white and dark gold is brown, so by day a gold or silver theme says "main" here. */
  words?: Color | "main"; bars?: Color | "main";
  /** The dvar Torah tile: a background, and a color for the picture on it. */
  tile?: { background: string; picture: Color };
  /** The missed part of a day on the Progress page. */
  missed?: Color;
  /** Last touches: single colors that differ from what the layout works out. Only what someone would miss. */
  adjust?: Overrides;
};
export type Form = Finishes & {
  name: string; description: string; light: Palette; dark: Palette; layout: Layout;
  /** It has a header picture, drawn by its theme.css. `"moves"`: the picture goes from day to night by itself, such as a sun that sets.
   *  The others fade. */
  art?: true | "moves";
  /** `counter.svg`: ten little pictures that fill in over the week. */
  counter?: true;
  /** Two drawings take turns in `counter.svg`, such as grapes and olives. */
  pair?: true;
  /** `add.svg`: a drawing for the +, for `add: "picture"`. Keep its middle dark enough for a white +. `"bare"`: the drawing says it by itself, so
   *  no + goes on it. Never draw a + with flared ends: it looks like a cross. */
  plus?: true | "bare";
  /** `bar-light.svg` and `bar-dark.svg`, for `bar: "picture"`, in a theme that draws them but uses another bar. */
  ownBar?: true;
  /** `texture.svg`: a see-through pattern that repeats, for `button: "texture"` and `fill: "texture"`. */
  texture?: true;
  /** `tip.svg`: a little picture at the end of a progress bar. */
  tip?: true;
};
export type Theme = {
  name: string; description: string; light: BaseColors; dark: BaseColors; art?: true; moves?: true;
  know?: { light: string; dark: string }; change?: { light?: Overrides; dark?: Overrides };
  /** CSS properties other than colors, set along with them. */
  touches?: { light: Touches; dark: Touches };
  /** Every shade of the page's blend, which words have to read on. */
  behind?: { light?: string[]; dark?: string[] };
  /** The finishes that aren't plain. The page shows them as data-button="rind" and so on. */
  finishes: Partial<Record<(typeof PARTS)[number] | "tip" | "counter", string>>;
  form: Form;
};
export type Touches = Partial<Record<(typeof TOUCHES)[number], string>>;
export const TOUCHES = ["--main-stops", "--second-stops", "--rind", "--rind-pale", "--check-image", "--know-tile", "--know-tile-ink", "--missed-fill", "--page-glow", "--page-blend", "--counter", "--tip", "--bar-picture", "--tick-picture", "--tick-picture-2", "--add-picture", "--add-sign", "--page-picture", "--texture"] as const;
export const FINISH_ATTRIBUTES = [...PARTS, "tip", "counter"] as const;

/** `day & night` becomes `day-night`, the name of its folders. */
export const slug = (name: string) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-");

/** What a layout does with a palette. `home` is true for the layout the theme was made for, where its hand-picked colors apply. */
function lay(p: Palette, layout: Layout, dark: boolean, home: boolean) {
  const { main, second, page, card } = p, adjust = home ? p.adjust : undefined;
  if (layout === 1 || !second) return { page, card, main, second: undefined, change: adjust };
  // In a layout the theme wasn't made for, a second color too pale to see on a card leaves thin things to the main one.
  const pale = !dark && contrast(second, card) < 2.4, words = home ? p.words : pale ? "main" : undefined, bars = home ? p.bars : words;
  const token = (c: Color | "main") => c === "main" ? "primary" as const : c;
  const thin: Overrides = { ...(words && { info: token(words), success: token(words), "highlight-2": token(words) }), ...(bars && { progress: token(bars), "success-solid": token(bars) }) };
  const change = { ...thin, ...adjust };
  // Dark gold and dark orange are brown, so at night a warm second color leaves the cards to the main one.
  const cards = dark && isWarm(second) ? main : second;
  if (layout === 3) return { page: tinted(main, dark ? 0.2 : 0.91, dark ? 0.065 : 0.06), card: tinted(main, dark ? 0.29 : 0.975, dark ? 0.07 : 0.018), main, second, change };
  if (layout === 4) return { page: tinted(cards, dark ? 0.16 : 0.985, dark ? 0.03 : 0.006), card: tinted(cards, dark ? 0.3 : 0.94, dark ? 0.08 : 0.055), main, second, change };
  // The buttons are the pale ones now, so links can't be. They take the color of the words.
  if (layout === 5) return { page, card, main: second, second: main, change: { ...(pale && ({ link: "info" } as Overrides)), ...adjust } };
  return { page, card, main, second, change };
}

/** Shades of a color that the words on it can still be read on. */
function shades(color: string, words: string): string[] {
  for (let step = 0.055; step > 0.01; step -= 0.005) { const all = [shift(color, -step), color, shift(color, step)]; if (all.every(c => contrast(c, words) >= 4.5)) return all; }
  return [color, color, color];
}
/** The color, if words in it can be read on the other one. */
const reads = (words: string | undefined, on: string) => words?.startsWith("#") && contrast(words, on) >= 4.5 ? (words as Color) : undefined;
/** Metal: the light shade in the middle, and the deep one on both sides. */
const band = ([deep, , light]: string[]) => [deep!, light!, deep!];
const stops = (all: readonly string[]) => `${all[0]},${all[1]} 50%,${all[2]}`;

/** Across the page from corner to corner, with a soft pool of the last color near the top and of the first near the bottom. */
const blendImage = (colors: Blend) => `radial-gradient(ellipse at 15% 25%,${colors.at(-1)}CC,transparent 48%),radial-gradient(ellipse at 85% 65%,${colors[0]}CC,transparent 50%),linear-gradient(160deg,${colors.join()})`;

/** The choices for the + and the bars that use the second color as a line or a strand. */
const EDGED = ["ring", "halo", "blend", "rind", "twist"];

/** Turns a form into what the app paints. The second part tries it another way, without touching the form. */
export function build(form: Form, tryOut: TryOut = {}): Theme {
  const f = { ...form, ...tryOut }, home = f.layout === form.layout;
  const one = (own: Palette, dark: boolean) => {
    // Other colors leave behind whatever was picked by hand to go with the old ones.
    const picked = tryOut.colors?.[dark ? "dark" : "light"];
    const p: Palette = picked ? { page: own.page, card: own.card, text: own.text, glow: own.glow, blend: own.blend, missed: own.missed, main: picked.main as Color, second: (picked.second as Color | undefined) ?? own.second } : own;
    const tried = tryOut.blend?.[dark ? "dark" : "light"], blend = tried === false ? undefined : tried ?? p.blend, behind = blend && blendShades(blend);
    const l = lay(p, f.layout, dark, home && !picked), swapped = f.layout === 5;
    const base: BaseColors = [l.page, l.card, l.main, l.second ?? l.main, p.text, p.extra ?? l.second ?? l.main];
    const secondShades = swapped ? p.mainShades : p.secondShades, mainShades = swapped ? p.secondShades : p.mainShades;
    const gradient = l.second && f.fill === "gradient";
    // Words on the holiday ribbon have to read on the gradient, so they are the theme's darkest color.
    const ribbon = secondShades ?? (l.second ? shades(l.second, onto(l.second, p.text)) : []);
    const ink = dark && contrast(ribbon[1] ?? l.page, l.page) >= 4.5 ? l.page : onto(ribbon[1] ?? l.main, p.text);
    const change: Overrides | undefined = gradient ? { holiday: "info-solid", ...l.change, "on-holiday": reads(l.change?.["on-holiday"], ribbon[1]!) ?? (ink as Color) } : l.change;
    const t = themeTokens(base, dark, change, l.second, behind), rind = l.second ? strong(l.second, l.card) : l.main;
    const tile = p.tile ?? (!dark && gradient && !swapped && f.layout !== 3 ? { background: `linear-gradient(165deg, ${ribbon[2]}, ${ribbon[1]})`, picture: l.main } : undefined);
    const picture = (name: string) => `url("/themes/${slug(form.name)}/${name}.svg")`;
    const touches: Touches = {
      ...((f.button === "gradient" || f.button === "shine" || f.bar === "stripes" || mainShades) && { "--main-stops": stops(mainShades ?? (f.button === "shine" ? band : (all: string[]) => all)(shades(t.primary, t["on-primary"]))) }),
      ...(l.second && (gradient || f.tick === "shine" || f.bar === "stripes") && { "--second-stops": stops(ribbon) }),
      ...((f.button === "rind" || f.button === "frame" || EDGED.includes(f.add ?? "") || EDGED.includes(f.bar ?? "") || f.card === "edge") && { "--rind": home && p.bars && p.bars !== "main" ? p.bars : rind, "--rind-pale": secondShades?.[2] ?? shift(l.second ?? l.main, dark ? 0.06 : 0.1) }),
      // A white checkmark disappears on the light end of a gradient, so that circle is one plain color.
      ...(gradient && onto(t["success-solid"], p.text) === "#FFFFFF" && { "--check-image": "none" }),
      ...(tile && { "--know-tile": tile.background, "--know-tile-ink": tile.picture }),
      // By day a see-through red is clean. On a dark card it turns to mud, so at night it is solid.
      ...((p.missed || dark) && { "--missed-fill": p.missed ?? (l.second ? shift(t["missed-solid"], -0.26) : "#9E3344") }),
      ...(f.page === "glow" && p.glow && { "--page-glow": p.glow }), ...(blend && { "--page-blend": blendImage(blend) }),
      ...((f.button === "texture" || f.fill === "texture") && { "--texture": picture("texture") }),
      ...(form.counter && { "--counter": picture("counter") }), ...(form.tip && { "--tip": picture("tip") }),
      ...((f.tick === "picture" || f.tick === "both") && { "--tick-picture": picture("tick") }), ...(f.tick === "picture2" && { "--tick-picture": picture("tick-2") }), ...(f.tick === "daynight" && { "--tick-picture": picture(dark ? "tick-2" : "tick") }), ...(f.tick === "both" && { "--tick-picture-2": picture("tick-2") }),
      ...((f.page === "picture" || f.page === "picture2" || f.page === "both") && { "--page-picture": picture({ picture: "page", picture2: "page-2", both: "page-both" }[f.page]) }), ...(f.add === "picture" && { "--add-picture": picture("add"), ...(form.plus === "bare" && { "--add-sign": "0" }) }),
      ...(f.bar === "picture" && { "--bar-picture": picture(dark ? "bar-dark" : "bar-light") }),
    };
    return { base, second: l.second, change, touches, behind };
  };
  const light = one(form.light, false), dark = one(form.dark, true);
  const finishes: Theme["finishes"] = { ...(form.tip && { tip: "on" }), ...(form.counter && { counter: "on" }) };
  for (const part of PARTS) if (f[part] && f[part] !== plain(part)) finishes[part] = f[part];
  return {
    name: form.name, description: form.description, ...(form.art && { art: true as const, ...(form.art === "moves" && { moves: true as const }) }), light: light.base, dark: dark.base,
    ...(light.second && dark.second && { know: { light: light.second, dark: dark.second } }),
    ...((light.behind || dark.behind) && { behind: { light: light.behind, dark: dark.behind } }), change: { light: light.change, dark: dark.change }, touches: { light: light.touches, dark: dark.touches }, finishes, form,
  };
}
export const defineTheme = (form: Form): Theme => build(form);
