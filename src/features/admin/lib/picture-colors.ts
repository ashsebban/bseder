// Two-color sets taken from a theme's header picture, for the theme builder.
import { contrast, fromLch, isWarm, lch } from "../../settings/lib/theme-tokens";
import type { Pair } from "../../../themes/menu";

const TURN = 2 * Math.PI, SLICES = 24;
const between = (a: number, b: number) => { const d = Math.abs(a - b) % TURN; return Math.min(d, TURN - d); };
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** The picture's real colors, the most noticeable first. Grays, near-black and near-white don't count. */
export function mainHues(pixels: readonly string[]): { hue: number; strength: number }[] {
  const slices = Array.from({ length: SLICES }, () => ({ weight: 0, x: 0, y: 0, strengths: [] as number[] }));
  for (const pixel of pixels) {
    const [light, strength, hue] = lch(pixel);
    if (strength < 0.02 || light < 0.15 || light > 0.97) continue;
    const slice = slices[Math.floor((((hue % TURN) + TURN) % TURN) / TURN * SLICES) % SLICES]!;
    slice.weight += strength; slice.x += Math.cos(hue) * strength; slice.y += Math.sin(hue) * strength; slice.strengths.push(strength);
  }
  const total = slices.reduce((sum, s) => sum + s.weight, 0), found: { hue: number; strength: number }[] = [];
  for (const s of [...slices].sort((a, b) => b.weight - a.weight)) {
    if (!s.weight || s.weight < total * 0.015 || found.length === 4) break;
    const hue = Math.atan2(s.y, s.x), strong = s.strengths.sort((a, b) => a - b);
    if (found.every(f => between(f.hue, hue) > 0.5)) found.push({ hue, strength: strong[Math.floor(strong.length * 0.8)]! });
  }
  return found;
}

/** Three sets, or none when the picture has no color. The main one is deep by day and light at night, so it can be seen on a card
 *  and words can be read on it. Gold and orange are brown when they are deep, so by day they are the second color when they can be. */
export function setsFromPicture(pixels: readonly string[], card: string, dark: boolean): Pair[] {
  const hues = mainHues(pixels);
  if (!hues.length) return [];
  type Hue = (typeof hues)[number];
  const warm = (h: Hue) => isWarm(fromLch([0.6, 0.12, h.hue]));
  const main = (h: Hue, by = 0) => {
    let light = (dark ? 0.76 : warm(h) ? 0.6 : 0.47) + by, color = "";
    for (let i = 0; i < 20; i += 1, light += dark ? 0.02 : -0.02) { color = fromLch([light, clamp(h.strength, 0.1, dark ? 0.15 : 0.19), h.hue]); if (contrast(color, card) >= 3) break; }
    return color;
  };
  const second = (h: Hue, by = 0) => fromLch([(dark ? 0.86 : 0.81) + by, clamp(h.strength, 0.07, dark ? 0.1 : 0.13), h.hue]);
  const cool = hues.filter(h => !warm(h)), mains = dark || !cool.length ? hues : cool, pairs: [Hue, Hue][] = [];
  // Every color gets a turn as the main one before any gets a second turn.
  for (let turn = 0; turn < hues.length; turn += 1) for (const m of mains) { const other = hues.filter(h => h !== m)[turn]; if (other) pairs.push([m, other]); }
  const sets = pairs.map(([m, s]): Pair => ({ main: main(m), second: second(s) }));
  // Not enough colors in the picture: two shades of one.
  for (const by of [0, -0.07, 0.07]) for (const m of mains) sets.push({ main: main(m, by), second: second(m, by / 2) });
  const seen = new Set<string>();
  return sets.filter(({ main, second }) => { const key = `${main} ${second}`; return !seen.has(key) && !!seen.add(key); }).slice(0, 3);
}

/** The files a theme's picture is made of, such as /themes/kiddush/day.svg. */
export const pictureFiles = (art: Element) => [...getComputedStyle(art).backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map(m => m[1]!);

/** The colors in a theme's picture, as it is drawn right now. */
export async function readPicture(art: Element): Promise<string[]> {
  const files = pictureFiles(art), canvas = document.createElement("canvas"), pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!files.length || !pen) return [];
  canvas.width = 96; canvas.height = 48;
  // The first one is on top, so it is drawn last.
  for (const file of files.reverse()) { const image = new Image(); image.src = file; await image.decode(); pen.drawImage(image, 0, 0, canvas.width, canvas.height); }
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height), pixels: string[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 200) pixels.push("#" + [data[i]!, data[i + 1]!, data[i + 2]!].map(n => n.toString(16).padStart(2, "0")).join(""));
  return pixels;
}
