// A logo in the colors of the theme. Each one keeps its shape and what it means. Only its colors change, and they are worked out from
// the theme's own, so a new theme needs nothing here. tests/logo-colors.test.ts checks every theme, day and night.
import { fromLch, isWarm, lch, mix } from "../../settings/lib/theme-tokens";

/** The theme, as the page paints it. */
export type ThemeColors = { main: string; second: string; text: string; card: string; dark: boolean };
export type LogoPalette = Record<`--${string}`, string>;

const GOLD = "#FFC24A", GREEN = "#17B863", FRUIT = "#E62F50", RED = 0.35;
const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** How far apart two hues are, in radians. */
const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const gray = (color: string) => lch(color)[1] < 0.03;

export function logoPalette({ main, second, text, card, dark }: ThemeColors): LogoPalette {
  // Behind the logo goes the theme's main color. Orange, gold and pale lime turn brown or olive when they are deep enough for white
  // letters, so those themes use their other color, or else the deep color of their words by day and of their cards by night.
  const deepens = (c: string) => { const [light, strength, hue] = lch(c); return light < 0.62 || strength < 0.03 || hue < 0.55 || hue > 2.2; };
  const base = [main, second].find(c => deepens(c) && !gray(c)) ?? (gray(main) && gray(second) ? main : dark ? card : text);
  const [baseLight, own, hue] = lch(base), plain = own < 0.03, strength = plain ? own : between(own * 1.05, 0.07, 0.2);
  const shade = (light: number, most = 0.2, turn = 0) => fromLch([light, plain ? own : Math.min(most, Math.max(strength, most > 0.1 ? 0.1 : 0)), hue + turn]);
  const top = dark ? 0.4 : between(baseLight + 0.04, plain ? 0.3 : 0.46, 0.585), tile = [shade(top), shade(top - (dark ? 0.17 : 0.15))] as const;

  // The light in the bet, the sun and the last check are the highlight: the theme's own if it stands out here, and gold if not.
  const stands = (c: string) => !gray(c) && apart(lch(c)[2], hue) > (plain ? 0 : 0.55);
  const highlight = [second, main].find(stands) ?? GOLD, [, glow, glowHue] = lch(highlight), lively = between(glow * 1.1, isWarm(highlight) ? 0.145 : 0.11, 0.17);
  const bright = (light: number, turn = 0) => fromLch([light, lively, glowHue + turn]);
  // The same on something pale, such as a white tile or the stone of the luchos, where it has to be deeper to be seen.
  const inked = (c: string) => { const [l, s, h] = lch(c); return fromLch([Math.min(l, isWarm(c) ? 0.72 : 0.58), Math.max(s, 0.13), isWarm(c) ? Math.min(h, 1.15) : h]); };
  // A theme without a second color gets a green check, for done. Not a red one: red and green together are somebody else's holiday.
  const mark = [second, main].find(stands), last = mark ? inked(mark) : !plain && apart(hue, RED) < 1.15 ? inked(GOLD) : GREEN, [lastLight, lastStrength, lastHue] = lch(last);

  // A sky goes from the highlight to the main color. From gold to blue it goes by way of pink, as skies do. Anything else is mixed,
  // because going around the color wheel would make it a rainbow.
  const dusk = isWarm(highlight) && !plain && (hue < 0.9 || apart(hue, 2.4) > 1), turn = -(((glowHue - hue) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const sky = [[0.88, 0], [0.77, 0.3], [0.65, 0.62], [0.5, 0.9]].map(([light, part]) => {
    if (dusk) return fromLch([light!, 0.15, glowHue + turn * part!]);
    const [, strength, mixed] = lch(mix(bright(0.8), shade(0.5), part!)); return fromLch([light!, strength, mixed]);
  });

  // The rimon stays red. Behind it goes whichever theme color is far enough from red.
  const behind = [second, main].find(c => !gray(c) && apart(lch(c)[2], RED) > 0.7) ?? GOLD, [, behindStrength, behindHue] = lch(behind), soft = between(behindStrength, isWarm(behind) ? 0.135 : 0.08, 0.15);
  const rimon = dark && !isWarm(behind) ? [fromLch([0.46, soft, behindHue]), fromLch([0.3, soft, behindHue])] : [fromLch([0.88, soft, behindHue]), fromLch([0.78, soft, behindHue])];

  return {
    "--tile-1": tile[0], "--tile-2": tile[1], "--shade": shade(0.2, 0.08),
    "--card-1": shade(0.995, 0.004), "--card-2": shade(0.955, 0.018), "--gap-1": shade(0.88, 0.055), "--gap-2": shade(0.83, 0.07), "--side-1": shade(0.86, 0.07), "--side-2": shade(0.75, 0.095),
    "--light-1": bright(0.88), "--light-2": bright(0.81),
    "--white-tile-1": dark ? tile[0] : shade(0.985, 0.01), "--white-tile-2": dark ? tile[1] : shade(0.915, 0.035),
    "--check-1": dark ? shade(0.995, 0.004) : shade(0.38, 0.12), "--check-2": dark ? shade(0.9, 0.035) : shade(0.24, 0.09),
    "--last-1": dark ? bright(0.87) : fromLch([lastLight + 0.05, lastStrength, lastHue]), "--last-2": dark ? bright(0.77) : fromLch([lastLight - 0.05, lastStrength, lastHue]),
    "--tri-0-1": shade(0.85, 0.1), "--tri-0-2": shade(0.75, 0.13), "--tri-1-1": bright(0.8, -0.35), "--tri-1-2": bright(0.71, -0.4), "--tri-2-1": shade(0.88, 0.11, 0.7), "--tri-2-2": shade(0.79, 0.13, 0.7), "--tri-3-1": bright(0.9), "--tri-3-2": bright(0.82), "--tri-4-1": "#FFFFFF", "--tri-4-2": shade(0.89, 0.04),
    "--night-1": shade(0.29, 0.1), "--night-2": shade(0.16, 0.07), "--sky-1": sky[0]!, "--sky-2": sky[1]!, "--sky-3": sky[2]!, "--sky-4": sky[3]!,
    "--far-1": shade(0.47, 0.15), "--far-2": shade(0.4, 0.14), "--mid-1": shade(0.38, 0.13), "--mid-2": shade(0.31, 0.12), "--near-1": shade(0.29, 0.1), "--near-2": shade(0.21, 0.09),
    "--stone-1": fromLch([0.99, 0.01, glowHue]), "--stone-2": fromLch([0.925, 0.03, glowHue]), "--line-1": fromLch([0.84, 0.05, glowHue]), "--line-2": fromLch([0.77, 0.06, glowHue]),
    "--tick-1": fromLch([lastLight + 0.05, lastStrength, lastHue]), "--tick-2": fromLch([lastLight - 0.04, lastStrength, lastHue]),
    "--rimon-1": rimon[0]!, "--rimon-2": rimon[1]!,
  };
}
/** What has to be told apart in each logo, for the test: what it is, the color, what it sits on, and how much contrast it needs. */
export const logoChecks = (p: LogoPalette): [string, string, string, number][] => [
  ["BE SEDER on its tile", p["--card-2"]!, p["--tile-1"]!, 3], ["the side on its tile", p["--side-2"]!, p["--tile-1"]!, 1.6], ["the light on its tile", p["--light-2"]!, p["--tile-1"]!, 1.8],
  ["the checks on their tile", p["--check-1"]!, p["--white-tile-2"]!, 5], ["the last check on its tile", p["--last-1"]!, p["--white-tile-1"]!, 1.9],
  ["the white triangles on their tile", p["--tri-4-2"]!, p["--tile-1"]!, 2.6], ["the bet of the sunset on the night", p["--sky-4"]!, p["--night-1"]!, 1.7],
  ["the luchos on their tile", p["--stone-2"]!, p["--tile-1"]!, 3], ["the tick on the stone", p["--tick-1"]!, p["--stone-1"]!, 1.9],
  ["the rimon on its tile", FRUIT, p["--rimon-1"]!, 1.25],
];
