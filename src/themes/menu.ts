// Everything a theme can choose from. A theme is a palette, one layout and a few finishes, so to try another look you change one
// word in its form. If two themes would want something, it belongs here. Nothing here names a theme.

import type { Blend, Form } from "./define";

/** Where the palette's colors go. Any palette works in any layout: a test tries all of them. */
export const LAYOUTS = {
  1: "One color. The main color does everything.",
  2: "Two colors. Main for what you do (buttons, tabs, links). Second for what you know (times, progress, done, the menu).",
  3: "Colored page. Like 2, but the page and the cards take on the main color.",
  4: "Colored cards. Like 2, but the page is nearly white and the cards take on the second color.",
  5: "Swapped. The second color is on the buttons, and the main one is for times and progress.",
} as const;

/** How things are painted. The first in each list is the plain one, and what a theme gets when it doesn't say. Colors always come
 *  from the palette. The styles are in finishes.css, and nowhere else. */
export const FINISHES = {
  /** Main buttons and the chosen tab. */
  button: {
    flat: "One color.",
    gradient: "Light to deep.",
    shine: "Polished metal: a light band across the middle.",
    rind: "A stripe of the second color under it, with a pale line between, like watermelon.",
    frame: "The second color all the way around, with a pale line inside.",
    outline: "Pale inside, with a line of the main color around it.",
    grain: "Wood grain over the color.",
    texture: "The theme's own pattern over the color: texture.svg.",
  },
  /** The round + on Calendar and Goals. */
  add: {
    same: "Like the other buttons.",
    second: "The second color.",
    ring: "A ring of the second color around it.",
    halo: "A thin line of the second color around it, with a gap between.",
    blend: "The second color shining from one corner.",
    pale: "The color of a card, with a line of the main color around it.",
    picture: "A drawing with a + on it: add.svg in the theme's pictures. It has its own shape.",
  },
  /** The outline of the +. */
  shape: {
    soft: "A square with soft corners.",
    circle: "Round.",
    arch: "Round on top, like a window or the luchos.",
    leaf: "Two round corners and two pointed ones.",
    diamond: "A square standing on its corner.",
    flower: "Eight petals.",
    star: "Six points, a Magen David.",
  },
  /** The second color wherever it fills something: the menu, progress, done and holidays. */
  fill: {
    flat: "One color.",
    gradient: "Deep to light.",
    grain: "Wood grain over the color.",
    texture: "The theme's own pattern over the color: texture.svg.",
  },
  /** Progress bars. */
  bar: {
    same: "The second color, plain or gradient, as chosen for it.",
    blend: "From the second color into the main one.",
    stripes: "Slanted stripes in two shades.",
    rind: "The main color, with a stripe of the second under it.",
    twist: "Strands of both colors, like a Havdalah candle.",
    shine: "Polished, with light along the top.",
    glow: "A soft light around it.",
    beads: "A string of round beads that fills in.",
    steps: "Little blocks with gaps between.",
    picture: "A drawing that repeats: bar-light.svg and bar-dark.svg in the theme's pictures.",
  },
  /** How thick the progress bars are. */
  size: {
    regular: "As thick as its style needs.",
    slim: "A thin line.",
    thick: "Twice as thick.",
  },
  /** The checkmark on something done. */
  tick: {
    same: "The second color, plain or gradient, as chosen for it.",
    shine: "Polished metal.",
    picture: "A drawing instead of a checkmark: tick.svg in the theme's pictures.",
    picture2: "The theme's other drawing, such as olives next to grapes: tick-2.svg.",
    both: "The two drawings, taking turns down a list.",
    daynight: "One drawing by day and the other by night.",
  },
  card: {
    plain: "One color.",
    fade: "A little of the main color toward one corner.",
    edge: "A thin line of the second color around it.",
  },
  /** On cards, buttons and boxes, all together. */
  corners: {
    soft: "A little round.",
    round: "Very round.",
    square: "Nearly square.",
  },
  /** Behind the cards. */
  page: {
    plain: "One color.",
    glow: "Light from the header picture on the top of the page. Uses the palette's `glow`.",
    fade: "A little of the main color at the top, fading down.",
    dots: "Small, faint dots.",
    stripes: "Wide, faint stripes.",
    grain: "Planks of wood.",
    picture: "A faint drawing that repeats: page.svg in the theme's pictures.",
    picture2: "The theme's other drawing: page-2.svg.",
    both: "The two drawings, taking turns: page-both.svg.",
  },
} as const;

export type Layout = keyof typeof LAYOUTS;
export type Finishes = { [Part in keyof typeof FINISHES]?: keyof (typeof FINISHES)[Part] };
export const PARTS = Object.keys(FINISHES) as (keyof typeof FINISHES)[];
/** The plain choice, which needs no styles. */
export const plain = (part: keyof typeof FINISHES) => Object.keys(FINISHES[part])[0]!;

/** Whether the theme has the drawing this choice needs. Checkmarks and pages use its counter's drawings when it has them. */
export const canUse = (form: Form, part: keyof typeof FINISHES, choice: string) =>
  choice === "picture" ? form[part] === "picture" || (part === "add" ? !!form.plus : part === "bar" ? !!form.ownBar : (part === "tick" || part === "page") && !!form.counter)
  : choice === "texture" ? !!form.texture
  : choice === "picture2" || choice === "both" || choice === "daynight" ? !!form.pair : true;

/** A main color and a second one, in place of the theme's. */
export type Pair = { main: string; second?: string };
/** A design somebody is trying out: a layout and finishes that differ from the theme's own. */
export type TryOut = Finishes & { layout?: Layout; /** Behind the page, by day and by night. `false` is none, for a theme that has one. */ blend?: { light?: Blend | false; dark?: Blend | false }; colors?: { light?: Pair; dark?: Pair } };
const isColor = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const isBlend = (v: unknown): v is Blend => Array.isArray(v) && (v.length === 2 || v.length === 3) && v.every(isColor);
/** Only what is still on the menu. What was saved on a phone can be older than the menu. */
export function onMenu(saved: unknown): TryOut | undefined {
  if (!saved || typeof saved !== "object") return undefined;
  const from = saved as Record<string, unknown>, out: Record<string, unknown> = {};
  if (Object.hasOwn(LAYOUTS, String(from.layout))) out.layout = Number(from.layout);
  for (const part of PARTS) if (typeof from[part] === "string" && Object.hasOwn(FINISHES[part], from[part])) out[part] = from[part];
  const blend = Object.fromEntries((["light", "dark"] as const).flatMap(mode => { const v = (from.blend as Record<string, unknown> | undefined)?.[mode]; return v === false || isBlend(v) ? [[mode, v]] : []; }));
  if (Object.keys(blend).length) out.blend = blend;
  const colors = Object.fromEntries((["light", "dark"] as const).flatMap(mode => {
    const v = (from.colors as Record<string, Partial<Pair> | undefined> | undefined)?.[mode];
    return isColor(v?.main) && (v!.second === undefined || isColor(v!.second)) ? [[mode, { main: v!.main, ...(v!.second && { second: v!.second }) }]] : [];
  }));
  if (Object.keys(colors).length) out.colors = colors;
  return Object.keys(out).length ? (out as TryOut) : undefined;
}
