// The one list of colors that pages use, and the template that fills it in for a theme.
// A theme gives six base colors. The template works out the rest and keeps text readable. A theme can
// then change single lines: `{ "secondary-button": "primary" }` makes every secondary button look
// like a primary one, and `{ missed: "#B3261E" }` gives it its own red.

/** [page, card, primary, highlight 1, text, highlight 2] */
export type BaseColors = readonly [string, string, string, string, string, string];

export const TOKENS = {
  page: "Behind everything", card: "Cards and sheets", "card-soft": "Quiet areas inside a card",
  text: "Main text", "text-quiet": "Less important text",
  border: "Lines and card edges", "border-strong": "Boxes you type in or tick", shadow: "Under raised things",
  primary: "The main button", "on-primary": "Text on the main button", link: "Links and icons you tap",
  "secondary-button": "Other buttons", "on-secondary-button": "Text on other buttons",
  selected: "The chosen tab or day", "on-selected": "Text on the chosen tab",
  nav: "The page you are on, in the menu", "on-nav": "Its text",
  progress: "Filled part of progress bars", "progress-track": "Empty part of progress bars",
  "label-1": "Solid label, first color", "on-label-1": "Text on it", "label-2": "Solid label, second color", "on-label-2": "Text on it",
  "highlight-1": "First highlight: text and icons", "highlight-1-soft": "First highlight: background",
  "highlight-2": "Second highlight: text and icons", "highlight-2-soft": "Second highlight: background",
  success: "Done: words", "success-solid": "Done: ticks and bars", "success-soft": "Behind done",
  warning: "Due soon: words", "warning-solid": "Due soon: bars", "warning-soft": "Behind due soon",
  missed: "Missed, errors, delete: words", "missed-solid": "Missed: bars", "missed-soft": "Behind missed",
} as const;
export type Token = keyof typeof TOKENS;
export type ThemeTokens = Record<Token, string>;
/** Another token's name, or a color of its own. */
export type Overrides = Partial<Record<Token, Token | `#${string}`>>;

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const hex = (c: readonly number[]) => "#" + c.map(n => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();
/** `amount` 0 gives a, 1 gives b. */
export const mix = (a: string, b: string, amount: number) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((n, i) => n + (y[i]! - n) * amount)); };
function light(color: string) {
  const [r, g, b] = rgb(color).map(n => { const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

const READABLE = 4.5; // the usual minimum for small text
const BLACK = "#0B0D12", WHITE = "#FFFFFF";
/** The same color, darkened or lightened only as far as it takes to read it on all of these. */
function readable(color: string, on: readonly string[], minimum = READABLE) {
  const works = (c: string) => on.every(back => contrast(c, back) >= minimum);
  const towards = Math.min(...on.map(back => contrast(BLACK, back))) >= Math.min(...on.map(back => contrast(WHITE, back))) ? BLACK : WHITE;
  for (let step = 0; step <= 20; step += 1) { const c = mix(color, towards, step / 20); if (works(c)) return c; }
  return towards;
}
const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((n, i) => n - rgb(b)[i]!));
/** A tint you can see. Pale colors need more of themselves than strong ones. */
function tint(card: string, color: string, dark: boolean) {
  const wanted = Math.min(dark ? 44 : 36, distance(card, color));
  return mix(card, color, wanted / Math.max(1, distance(card, color)));
}
const onto = (fill: string, ink: string) => contrast(ink, fill) >= READABLE ? ink : contrast(WHITE, fill) >= READABLE ? WHITE : "#000000";

export function themeTokens([page, card, primary, first, ink, second]: BaseColors, dark: boolean, overrides: Overrides = {}): ThemeTokens {
  const soft = mix(card, ink, dark ? 0.07 : 0.04);
  const back = [page, card, soft];
  const meaning = (color: string) => { const under = tint(card, color, dark); return [readable(color, [...back, under]), under] as const; };
  const one = tint(card, primary, dark), two = tint(card, distance(second, primary) > 40 ? second : first, dark);
  const solids = { "success-solid": dark ? "#7ED3A1" : "#27805F", "warning-solid": dark ? "#F5C36E" : "#E08A0B", "missed-solid": dark ? "#F88787" : "#DC2626" };
  const [success, successSoft] = meaning(solids["success-solid"]);
  const [warning, warningSoft] = meaning(solids["warning-solid"]);
  const [missed, missedSoft] = meaning(solids["missed-solid"]);
  const tokens: ThemeTokens = {
    page, card, "card-soft": soft,
    text: readable(ink, [...back, one, two]), "text-quiet": readable(mix(ink, card, 0.26), [...back, one, two]),
    border: mix(card, ink, dark ? 0.22 : 0.15), "border-strong": readable(mix(card, ink, 0.35), [card], 3), shadow: dark ? "#000000" : ink,
    primary, "on-primary": onto(primary, ink), link: readable(primary, back),
    "secondary-button": card, "on-secondary-button": readable(ink, back),
    selected: primary, "on-selected": onto(primary, ink),
    nav: primary, "on-nav": onto(primary, ink), progress: primary, "progress-track": mix(card, ink, dark ? 0.22 : 0.13),
    "label-1": first, "on-label-1": onto(first, ink), "label-2": second, "on-label-2": onto(second, ink),
    "highlight-1": readable(primary, [...back, one]), "highlight-1-soft": one,
    "highlight-2": readable(second, [...back, two]), "highlight-2-soft": two,
    ...solids, success, "success-soft": successSoft, warning, "warning-soft": warningSoft, missed, "missed-soft": missedSoft,
  };
  const result = { ...tokens };
  for (const [name, value] of Object.entries(overrides) as [Token, string][]) result[name] = value.startsWith("#") ? value.toUpperCase() : tokens[value as Token];
  // A theme picks one color for done, due soon or missed. The words and the background follow from it, unless it chose those too.
  for (const name of ["success", "warning", "missed"] as const) if (overrides[`${name}-solid`]) {
    const solid = result[`${name}-solid`], [text, under] = meaning(solid), soft = overrides[`${name}-soft`] ? result[`${name}-soft`] : under;
    result[`${name}-soft`] = soft;
    if (!overrides[name]) result[name] = soft === under ? text : readable(solid, [...back, soft]);
  }
  for (const [name, color] of [["highlight-1", primary], ["highlight-2", second]] as const)
    if (overrides[`${name}-soft`] && !overrides[name]) result[name] = readable(color, [...back, result[`${name}-soft`]]);
  // A new background may need new text on it, unless the theme chose that too.
  for (const [fill, text] of ON) if (overrides[fill] && !overrides[text]) result[text] = onto(result[fill], ink);
  return result;
}
const ON: [Token, Token][] = [["primary", "on-primary"], ["secondary-button", "on-secondary-button"], ["selected", "on-selected"], ["nav", "on-nav"], ["label-1", "on-label-1"], ["label-2", "on-label-2"]];

/** The CSS names the pages use, as "r g b". A few in-between shades are worked out from the list here. */
export function cssColors(t: ThemeTokens, dark: boolean) {
  const back = [t.page, t.card, t["card-soft"]];
  const family = (color: string) => { const soft = tint(t.card, color, dark); return { soft, line: mix(soft, color, 0.3), text: readable(color, [...back, soft]) }; };
  const [one, two] = [family(t["label-1"]), family(t["label-2"])];
  const colors: Record<string, string> = {
    canvas: t.page, surface: t.card, "surface-muted": t["card-soft"], line: t.border, "line-strong": t["border-strong"],
    text: t.text, "text-muted": t["text-quiet"], "text-subtle": t["text-quiet"], shadow: t.shadow,
    brand: t.primary, "brand-strong": mix(t.primary, dark ? WHITE : BLACK, 0.12), "brand-foreground": t["on-primary"],
    "brand-text": t.link, "brand-soft": t["highlight-1-soft"],
    "button-2": t["secondary-button"], "button-2-foreground": t["on-secondary-button"],
    "selection-solid": t.selected, "selection-foreground": t["on-selected"], "nav-solid": t.nav, "nav-foreground": t["on-nav"],
    "progress-solid": t.progress, "progress-foreground": onto(t.progress, t.text), "progress-track": t["progress-track"],
    "secondary-solid": t["label-1"], "secondary-foreground": t["on-label-1"], secondary: one.text, "secondary-ink": one.text, "secondary-soft": one.soft, "secondary-line": one.line,
    "tertiary-solid": t["label-2"], "tertiary-foreground": t["on-label-2"], tertiary: t["highlight-2"], "tertiary-ink": t["highlight-2"], "tertiary-soft": t["highlight-2-soft"], "tertiary-line": two.line,
    planned: t["border-strong"], penalty: t["missed-solid"], urgent: t.warning, "urgent-soft": t["warning-soft"],
  };
  for (const [css, name] of [["success", "success"], ["warning", "warning"], ["destructive", "missed"]] as const) {
    colors[css] = colors[`${css}-strong`] = t[name]; colors[`${css}-soft`] = t[`${name}-soft`];
    colors[`${css}-line`] = mix(t[`${name}-soft`], t[`${name}-solid`], 0.4);
    colors[`${css}-solid`] = t[`${name}-solid`]; colors[`${css}-foreground`] = onto(t[`${name}-solid`], t.text);
  }
  return Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, rgb(color).join(" ")]));
}

/** Every place text sits on a background. Empty when a theme can be read everywhere. */
export function unreadable(t: ThemeTokens) {
  const pairs: [Token, Token][] = [
    ...(["text", "text-quiet"] as const).flatMap(x => (["page", "card", "card-soft", "highlight-1-soft", "highlight-2-soft"] as const).map((y): [Token, Token] => [x, y])),
    ...ON.map(([fill, text]): [Token, Token] => [text, fill]),
    ...(["page", "card"] as const).map((y): [Token, Token] => ["link", y]),
    ...(["highlight-1", "highlight-2", "success", "warning", "missed"] as const).flatMap((x): [Token, Token][] => [[x, "card"], [x, `${x}-soft`]]),
  ];
  return pairs.filter(([text, fill]) => contrast(t[text], t[fill]) < READABLE).map(([text, fill]) => `${text} on ${fill}`);
}
