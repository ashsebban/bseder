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
  info: "Things you read, such as times: words and icons", "info-solid": "The same color as it is", "info-soft": "Behind them",
  progress: "Filled part of progress bars", "progress-track": "Empty part of progress bars",
  "label-1": "Solid label, first color", "on-label-1": "Text on it", "label-2": "Solid label, second color", "on-label-2": "Text on it",
  "highlight-1": "First highlight: text and icons", "highlight-1-soft": "First highlight: background",
  "highlight-2": "Second highlight: text and icons", "highlight-2-soft": "Second highlight: background",
  holiday: "Holidays on the calendar", "on-holiday": "Their names",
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
// Lightness, strength and hue, as the eye sees them (OKLCH). Mixing plain red, green and blue turns purple on cream gray;
// changing only the lightness keeps a color itself.
type LCH = [lightness: number, strength: number, hue: number];
export function lch(color: string): LCH {
  const [r, g, b] = rgb(color).map(n => { const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), Math.atan2(y, x)];
}
/** How strong a color is: 0 is gray, a calm gold about 0.10, a hot orange 0.22. */
export const strength = (color: string) => lch(color)[1];
/** Back to #hex. A color screens can't show is made a little weaker until they can. */
export function fromLch([light, strength, hue]: LCH): string {
  for (let c = strength; ; c -= 0.004) {
    const x = Math.max(0, c) * Math.cos(hue), y = Math.max(0, c) * Math.sin(hue);
    const l = (light + 0.3963377774 * x + 0.2158037573 * y) ** 3, m = (light - 0.1055613458 * x - 0.0638541728 * y) ** 3, s = (light - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c <= 0 || out.every(v => v >= -0.0005 && v <= 1.0005)) return hex(out.map(v => { const u = Math.min(1, Math.max(0, v)); return 255 * (u <= 0.0031308 ? u * 12.92 : 1.055 * u ** (1 / 2.4) - 0.055); }));
  }
}
/** The same color, darker or lighter only as far as it takes to read it on all of these. */
function readable(color: string, on: readonly string[], minimum = READABLE, richer = 1) {
  const works = (c: string) => on.every(back => contrast(c, back) >= minimum);
  const darker = Math.min(...on.map(back => contrast(BLACK, back))) >= Math.min(...on.map(back => contrast(WHITE, back)));
  if (works(color)) return color;
  // `richer` adds color on the way: a pale green that is only made darker turns to mud.
  const [light, pale, hue] = lch(color), strength = pale * (darker ? richer : 1), end = darker ? 0.1 : 1;
  // Gold that is only made darker turns mustard and then brown, so it goes toward amber on the way.
  const amber = darker && richer > 1 && hue > 1.1 && hue < 1.8 ? 1.06 - hue : 0;
  for (let step = 1; step <= 40; step += 1) {
    const c = fromLch([light + ((end - light) * step) / 40, strength, hue + amber * Math.min(1, step / 8)]); if (works(c)) return c;
  }
  return darker ? BLACK : WHITE;
}
/** How far apart two colors are around the color wheel, from 0 to 180. Too gray to have a real color counts as 0. */
function apart(a: string, b: string) {
  const [[, c1, h1], [, c2, h2]] = [lch(a), lch(b)], turn = (Math.abs(h1 - h2) * 180) / Math.PI;
  return Math.min(c1, c2) < 0.035 ? 0 : Math.min(turn, 360 - turn);
}
/** Red and amber mean the same in every theme, so they stay red and amber. But the same red everywhere looks pasted on, so it goes a
 *  little way toward the theme's own color, at most `most` around the color wheel, and is a little quieter. Only toward rose: the other
 *  way is orange, and next to gold or green that is brown. */
function leaning(color: string, toward: string, most: number, quieter: number) {
  const [light, strength, hue] = lch(color), [, theirs, goal] = lch(toward), turn = Math.atan2(Math.sin(goal - hue), Math.cos(goal - hue));
  return fromLch([light, strength * quieter, hue + (theirs < 0.035 ? 0 : Math.max(-most, Math.min(-most / 4, turn * 0.5)))]);
}
/** A soft background that still looks like its color. */
function tint(card: string, color: string, dark: boolean, deeper = 0, lively = false) {
  const [light] = lch(card), [, strength, hue] = lch(color);
  // Two that need care. Pale brown looks pink unless it is quieter. Dark gold looks like mud unless it is quieter and warmer.
  const brown = hue > 0.55 && hue < 1.3 && strength < 0.12, gold = dark && hue > 0.9 && hue < 2.1 && !lively;
  const kept = strength < 0.02 ? strength : brown ? (dark ? 0.038 : 0.03) : gold ? 0.045 : dark ? Math.min(0.095, Math.max(lively ? 0.085 : 0.065, strength * 0.6)) : Math.min(lively ? 0.075 : 0.06, Math.max(lively ? 0.06 : 0.045, strength * (lively ? 0.6 : 0.4)));
  // Pale orange looks pink too, so it leans toward apricot.
  const orange = lively && !dark && !brown && hue > 0.5 && hue < 1.05;
  // Dark gold and dark orange are brown. So at night, behind a warm color, comes the card's own color, lighter.
  if (lively && dark && hue > 0.55 && hue < 1.9) { const [, own, cardHue] = lch(card); return fromLch([light + 0.1 + deeper, Math.min(0.1, Math.max(0.05, own * 1.25)), cardHue]); }
  return fromLch([dark ? light + 0.09 + deeper : light - 0.07 - deeper, kept, gold && !brown ? hue - 0.3 : orange ? Math.min(hue + 0.55, 1.25) : brown && !dark ? Math.min(hue + 0.25, 1.3) : hue]);
}
/** The same color, lighter or darker by a little. */
export const shift = (color: string, by: number) => { const [light, strength, hue] = lch(color); return fromLch([Math.min(0.99, Math.max(0.05, light + by)), strength * (by > 0 ? Math.max(0.4, 1 - by * 4) : 1.05), hue]); };
/** A color of this lightness with a hint of another one. */
export const tinted = (color: string, light: number, most: number) => { const [, strength, hue] = lch(color); return fromLch([light, Math.min(most, strength * 0.7), hue]); };
/** Orange, gold and yellow, which turn brown when they are dark. */
export const isWarm = (color: string) => { const [, strength, hue] = lch(color); return strength > 0.03 && hue > 0.55 && hue < 1.9; };
/** Strong enough to see as a thin line on a card. */
export const strong = (color: string, card: string) => readable(color, [card], 2.4, 1.4);
export const onto = (fill: string, ink: string) => contrast(ink, fill) >= READABLE ? ink : contrast(WHITE, fill) >= READABLE ? WHITE : "#000000";

/**
 * `know` is the theme's second color: things you know, such as the page you are on, times, progress and done. The main color is
 * for things you do. Each theme picks it by hand. The four plain themes leave it out: they are one color, and done is that color too.
 */
export function themeTokens([page, card, primary, first, ink, second]: BaseColors, dark: boolean, changes: Overrides = {}, know?: string, behind: readonly string[] = []): ThemeTokens {
  // These three soft backgrounds go together, so changing the first changes the others.
  const overrides = { ...changes };
  if (know) for (const [from, to] of [["highlight-2-soft", "info-soft"], ["info-soft", "success-soft"], ["highlight-2-soft", "holiday"]] as const)
    if (overrides[from] && !overrides[to]) overrides[to] = overrides[from];
  const soft = mix(card, ink, dark ? 0.07 : 0.04);
  const back = [page, card, soft, ...behind];
  const meaning = (color: string) => { const under = tint(card, color, dark, 0, Boolean(know)); return [readable(color, [...back, under]), under] as const; };
  // The second highlight is whichever color is further from the main one, so two things side by side look different.
  // In a theme of all one color, such as Techelet, it is a deeper shade instead.
  const other = know ?? (apart(first, primary) > apart(second, primary) + 15 ? first : second);
  const lively = Boolean(know);
  const one = tint(card, primary, dark, 0, lively), chosen = know && overrides["info-soft"];
  const two = chosen?.startsWith("#") ? chosen : tint(card, other, dark, apart(other, primary) < 25 ? 0.05 : 0, lively);
  const track = mix(card, ink, dark ? 0.22 : 0.13);
  // A pale second color is lovely behind the menu, but a thin bar or a tick in it would vanish, so those are a little stronger.
  const bar = know ? readable(know, [card, track], 2.4, 1.4) : readable(primary, [card, track], 2.4);
  const alert = (plain: string, lean: number, soft: number) => know ? leaning(plain, primary, lean, soft) : plain;
  const solids = { "success-solid": bar, "warning-solid": alert(dark ? "#F5C36E" : "#E08A0B", 0.14, 0.95), "missed-solid": alert(dark ? "#F88787" : "#DC2626", 0.38, dark ? 0.9 : 0.78) };
  const [success, successSoft] = meaning(solids["success-solid"]);
  const [warning, warningSoft] = meaning(solids["warning-solid"]);
  const [missed, missedSoft] = meaning(solids["missed-solid"]);
  const holiday = know ? two : tint(card, first, dark);
  const tokens: ThemeTokens = {
    page, card, "card-soft": soft,
    text: readable(ink, [...back, one, two]), "text-quiet": readable(mix(ink, card, 0.26), [...back, one, two]),
    border: mix(card, ink, dark ? 0.22 : 0.15), "border-strong": readable(mix(card, ink, 0.35), [card], 3), shadow: dark ? "#000000" : ink,
    primary, "on-primary": onto(primary, ink), link: readable(primary, back),
    "secondary-button": card, "on-secondary-button": readable(ink, back),
    selected: primary, "on-selected": onto(primary, ink),
    nav: know ?? primary, "on-nav": onto(know ?? primary, ink), progress: bar, "progress-track": track,
    info: know ? readable(know, [...back, two], READABLE, 1.4) : readable(primary, back), "info-solid": know ?? primary, "info-soft": know ? two : one,
    "label-1": know ?? first, "on-label-1": onto(know ?? first, ink), "label-2": second, "on-label-2": onto(second, ink),
    "highlight-1": readable(primary, [...back, one]), "highlight-1-soft": one,
    "highlight-2": readable(other, [...back, two], READABLE, know ? 1.4 : 1), "highlight-2-soft": two,
    holiday, "on-holiday": know ? readable(know, [...back, two], READABLE, 1.4) : readable(first, [...back, holiday]),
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
  if (know && overrides["success-soft"] && !overrides.success) result.success = readable(result["success-solid"], [...back, result["success-soft"]]);
  for (const [name, color] of [["highlight-1", primary], ["highlight-2", other]] as const)
    if (overrides[`${name}-soft`] && !overrides[name]) result[name] = readable(color, [...back, result[`${name}-soft`]]);
  if (overrides["card-soft"] || overrides["highlight-1-soft"] || overrides["highlight-2-soft"]) for (const name of ["text", "text-quiet"] as const)
    if (!overrides[name]) result[name] = readable(result[name], [page, card, result["card-soft"], result["highlight-1-soft"], result["highlight-2-soft"]]);
  // A theme can point words at another color, such as `info: "primary"`. They still have to read on their own soft background.
  for (const name of ["info", "success", "warning", "missed", "highlight-1", "highlight-2"] as const) if (overrides[name] && !overrides[name].startsWith("#"))
    result[name] = readable(result[name], [page, card, result[`${name}-soft`]]);
  // Words that sit right on a blended page have to read on all of it, also the ones a theme picked by hand.
  if (behind.length) for (const [name, own] of WORDS) result[name] = readable(result[name], [page, card, ...(own ? [result[own]] : []), ...behind]);
  // A new background may need new text on it, unless the theme chose that too.
  for (const [fill, text] of ON) if (overrides[fill] && !overrides[text]) result[text] = onto(result[fill], ink);
  return result;
}
/** Words, and the soft background each can also sit on. */
const WORDS: [Token, Token?][] = [["text"], ["text-quiet"], ["link"], ["on-secondary-button"], ["info", "info-soft"], ["highlight-1", "highlight-1-soft"], ["highlight-2", "highlight-2-soft"], ["success", "success-soft"], ["warning", "warning-soft"], ["missed", "missed-soft"]];
const ON: [Token, Token][] = [["primary", "on-primary"], ["secondary-button", "on-secondary-button"], ["selected", "on-selected"], ["nav", "on-nav"], ["label-1", "on-label-1"], ["label-2", "on-label-2"], ["holiday", "on-holiday"]];

/** The CSS names the pages use, as "r g b". A few in-between shades are worked out from the list here. */
export function cssColors(t: ThemeTokens, dark: boolean) {
  const twoColors = t["info-solid"] !== t.primary;
  const back = [t.page, t.card, t["card-soft"]];
  const family = (color: string) => { const soft = tint(t.card, color, dark, 0, twoColors); return { soft, line: mix(soft, color, 0.3), text: readable(color, [...back, soft]) }; };
  const [one, two] = [family(t["label-1"]), family(t["label-2"])];
  if (t["label-1"] === t["info-solid"]) Object.assign(one, { soft: t["info-soft"], line: mix(t["info-soft"], t["info-solid"], 0.3), text: t.info });
  const colors: Record<string, string> = {
    canvas: t.page, surface: t.card, "surface-muted": t["card-soft"], line: t.border, "line-strong": t["border-strong"],
    text: t.text, "text-muted": t["text-quiet"], "text-subtle": t["text-quiet"], shadow: t.shadow,
    brand: t.primary, "brand-strong": mix(t.primary, dark ? WHITE : BLACK, 0.12), "brand-foreground": t["on-primary"],
    "brand-text": t.link, "brand-soft": t["highlight-1-soft"],
    // Behind Shabbos in the month and things on the schedule. Half the soft color, because a little pink over pale green is gray.
    "brand-wash": twoColors ? mix(t.card, t["highlight-1-soft"], 0.5) : mix(t.card, t.primary, 0.1),
    "button-2": t["secondary-button"], "button-2-foreground": t["on-secondary-button"],
    "selection-solid": t.selected, "selection-foreground": t["on-selected"], "nav-solid": t.nav, "nav-foreground": t["on-nav"],
    "progress-solid": t.progress, "progress-foreground": onto(t.progress, t.text), "progress-track": t["progress-track"],
    "progress-ring": t.progress, "progress-small": t.progress,
    info: t.info, "info-solid": t["info-solid"], "info-soft": t["info-soft"],
    "secondary-solid": t["label-1"], "secondary-foreground": t["on-label-1"], secondary: one.text, "secondary-ink": one.text, "secondary-soft": one.soft, "secondary-line": one.line,
    "tertiary-solid": t["label-2"], "tertiary-foreground": t["on-label-2"], tertiary: t["highlight-2"], "tertiary-ink": t["highlight-2"], "tertiary-soft": t["highlight-2-soft"], "tertiary-line": two.line,
    holiday: t.holiday, "holiday-foreground": t["on-holiday"], "holiday-line": mix(t.holiday, t["label-1"], 0.3),
    planned: t["border-strong"], penalty: t["missed-solid"], urgent: t.warning, "urgent-soft": t["warning-soft"],
  };
  for (const [css, name] of [["success", "success"], ["warning", "warning"], ["destructive", "missed"]] as const) {
    colors[css] = colors[`${css}-strong`] = t[name]; colors[`${css}-soft`] = t[`${name}-soft`];
    colors[`${css}-line`] = mix(t[`${name}-soft`], t[`${name}-solid`], 0.4);
    colors[`${css}-solid`] = t[`${name}-solid`]; colors[`${css}-foreground`] = onto(t[`${name}-solid`], t.text);
  }
  return Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, rgb(color).join(" ")]));
}

/** Every color a blend of these can show. Two pastels can mix into something darker than both, so the ends aren't enough. */
export function blendShades(colors: readonly string[]): string[] {
  const [a, b, c] = [colors[0]!, colors[1]!, colors[2] ?? colors[1]!], steps = 8, all = new Set<string>();
  for (let i = 0; i <= steps; i += 1) for (let j = 0; i + j <= steps; j += 1) all.add(i + j === 0 ? c : mix(mix(a, b, j / (i + j)), c, 1 - (i + j) / steps));
  return [...all];
}
/** Every place text sits on a background. Empty when a theme can be read everywhere. */
export function unreadable(t: ThemeTokens, behind: readonly string[] = []) {
  const pairs: [Token, Token][] = [
    ...(["text", "text-quiet"] as const).flatMap(x => (["page", "card", "card-soft", "highlight-1-soft", "highlight-2-soft"] as const).map((y): [Token, Token] => [x, y])),
    ...ON.map(([fill, text]): [Token, Token] => [text, fill]),
    ...(["page", "card"] as const).map((y): [Token, Token] => ["link", y]),
    ["info", "page"], ["info", "card"],
    // A theme without a second color yet keeps its old link color here, which was only ever made for the page and cards.
    ...(t["info-solid"] !== t.primary ? [["info", "info-soft"] as [Token, Token]] : []),
    ...(["highlight-1", "highlight-2", "success", "warning", "missed"] as const).flatMap((x): [Token, Token][] => [[x, "card"], [x, `${x}-soft`]]),
  ];
  return [...pairs.filter(([text, fill]) => contrast(t[text], t[fill]) < READABLE).map(([text, fill]) => `${text} on ${fill}`),
    ...WORDS.filter(([text]) => behind.some(shade => contrast(t[text], shade) < READABLE)).map(([text]) => `${text} on the blend`)];
}
