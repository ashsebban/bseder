// The form every theme fills in. A theme is `src/themes/<name>/theme.ts`, its pictures in `public/themes/<name>/`, and, if it has
// art of its own, `theme.css` beside the form. See "Adding a theme" in docs/DESIGN.md.
import { onto, type BaseColors, type Overrides } from "../features/settings/lib/theme-tokens";

type Color = `#${string}`;
/** One look, for day or for night. */
export type Look = {
  page: Color; card: Color; text: Color;
  /** Things you do: buttons, tabs, links, the day you picked. */
  do: Color;
  /** Things you know: the page you are on, times, progress, done. Pick it by hand and look at it. Left out in the four plain
   *  themes, which are one color. */
  know?: Color;
  /** Light from the header picture falling on the top of the page. */
  glow?: Color;
  /** A third color for small tags, if the theme has one. */
  extra?: Color;
  /** `know` as a gradient, from its start to its end, such as `["#FF4B14", "#FF7F1F 55%", "#FFC247"]`. */
  gradient?: string[];
  /** The dvar Torah tile: a background, and a color for the picture on it. */
  tile?: { background: string; picture: Color };
  /** The missed part of a day on the Progress page. */
  missed?: Color;
  /** Single colors that differ from what the template works out. Only what someone would miss. */
  change?: Overrides;
};
export type Theme = {
  name: string; description: string; light: BaseColors; dark: BaseColors; art?: true;
  know?: { light: string; dark: string }; change?: { light?: Overrides; dark?: Overrides };
  /** CSS properties other than colors, set along with them. */
  touches?: { light: Touches; dark: Touches };
};
export type Touches = Partial<Record<(typeof TOUCHES)[number], string>>;
export const TOUCHES = ["--know-stops", "--check-image", "--know-tile", "--know-tile-ink", "--missed-fill", "--page-glow", "--counter"] as const;

/** `day & night` becomes `day-night`, the name of its folders. */
export const slug = (name: string) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-");

export function defineTheme({ name, description, art, counter, light, dark }: {
  name: string; description: string; light: Look; dark: Look;
  /** It has pictures of its own, drawn by its theme.css. */
  art?: true;
  /** Ten little pictures that fill in over the week, in `public/themes/<name>/counter.svg`. */
  counter?: true;
}): Theme {
  const colors = (l: Look): BaseColors => [l.page, l.card, l.do, l.know ?? l.do, l.text, l.extra ?? l.know ?? l.do];
  const tick = (l: Look) => { const done = l.change?.["success-solid"]; return done === "primary" ? l.do : done; };
  const touches = (l: Look, night: boolean): Touches => ({
    ...(l.gradient && { "--know-stops": l.gradient.join(",") }),
    // A white checkmark disappears on the light end of a gradient, so that circle is one plain color.
    ...(l.gradient && tick(l) && onto(tick(l)!, l.text) === "#FFFFFF" && { "--check-image": "none" }),
    ...(l.tile && { "--know-tile": l.tile.background, "--know-tile-ink": l.tile.picture }),
    // By day a see-through red is clean. On a dark card it turns to mud, so at night it is solid.
    ...((l.missed || night) && { "--missed-fill": l.missed ?? "#9E3344" }),
    ...(l.glow && { "--page-glow": l.glow }),
    ...(counter && { "--counter": `url("/themes/${slug(name)}/counter.svg")` }),
  });
  // Words on the holiday ribbon have to read on the gradient, so they are the theme's darkest color.
  const change = (l: Look, night: boolean): Overrides | undefined =>
    l.gradient ? { holiday: "info-solid", "on-holiday": night ? l.page : l.text, ...l.change } : l.change;
  return {
    name, description, ...(art && { art }), light: colors(light), dark: colors(dark), ...(light.know && dark.know && { know: { light: light.know, dark: dark.know } }),
    change: { light: change(light, false), dark: change(dark, true) }, touches: { light: touches(light, false), dark: touches(dark, true) },
  };
}
